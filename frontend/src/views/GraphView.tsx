import '@xyflow/react/dist/style.css';
import {
  Background,
  Controls,
  type Edge,
  Handle,
  MarkerType,
  type Node,
  type NodeProps,
  Position,
  ReactFlow,
} from '@xyflow/react';
import { type CSSProperties, useMemo } from 'react';

import type { RiskLevel, Task } from '../lib/types';

import { formatDate, RISK_VAR } from '../lib/format';
import { useSession } from '../lib/session';
import { useProjectData } from '../lib/useProjectData';

interface NodeData extends Record<string, unknown> {
  assignee: string;
  level: RiskLevel;
  task: Task;
}

const NODE_W = 190;
const NODE_H = 92;
const COL_GAP = 50;
const ROW_GAP = 34;

const depthOf = (
  task: Task,
  byId: Map<number, Task>,
  cache: Map<number, number>,
): number => {
  const cached = cache.get(task.id);
  if (cached !== undefined) return cached;
  const parents = task.dependsOn
    .map((id) => byId.get(id))
    .filter((item): item is Task => item !== undefined);
  const depth = parents.length
    ? 1 + Math.max(...parents.map((parent) => depthOf(parent, byId, cache)))
    : 0;
  cache.set(task.id, depth);
  return depth;
};

const ProcedureNode = ({ data }: NodeProps<Node<NodeData>>) => {
  const { openTask } = useSession();
  const { assignee, level, task } = data;
  return (
    <button
      className="rf-node"
      onClick={() => openTask(task.id)}
      style={{ '--c': RISK_VAR[level] } as CSSProperties}
      type="button"
    >
      <Handle position={Position.Left} type="target" />
      <b>{task.name}</b>
      <small>
        {assignee} · до {formatDate(task.dueDate)}
      </small>
      <div className="bar">
        <i style={{ width: `${task.progress}%` }} />
      </div>
      <Handle position={Position.Right} type="source" />
    </button>
  );
};

const nodeTypes = { procedure: ProcedureNode };

export const GraphView = () => {
  const { employeeById, riskOf, tasks } = useProjectData();

  const { edges, nodes } = useMemo(() => {
    const byId = new Map(tasks.map((task) => [task.id, task]));
    const cache = new Map<number, number>();
    const rows = new Map<number, number>();
    const flowNodes: Node<NodeData>[] = tasks.map((task) => {
      const column = depthOf(task, byId, cache);
      const row = rows.get(column) ?? 0;
      rows.set(column, row + 1);
      return {
        data: {
          assignee:
            task.assigneeId === null
              ? 'Не назначен'
              : (employeeById.get(task.assigneeId)?.name ?? ''),
          level: riskOf(task).level,
          task,
        },
        id: String(task.id),
        position: {
          x: column * (NODE_W + COL_GAP),
          y: row * (NODE_H + ROW_GAP),
        },
        type: 'procedure',
      };
    });
    const flowEdges: Edge[] = tasks.flatMap((task) =>
      task.dependsOn.map((id) => ({
        animated: byId.get(id)?.status !== 'done',
        id: `${id}-${task.id}`,
        markerEnd: { type: MarkerType.ArrowClosed },
        source: String(id),
        target: String(task.id),
      })),
    );
    return { edges: flowEdges, nodes: flowNodes };
  }, [employeeById, riskOf, tasks]);

  return (
    <section className="glass panel full" style={{ '--i': 0 } as CSSProperties}>
      <h2>
        Граф процедур <span>колесо мыши — масштаб, перетаскивание — сдвиг</span>
      </h2>
      <div className="flow-wrap">
        <ReactFlow
          edges={edges}
          fitView
          fitViewOptions={{ padding: 0.12 }}
          minZoom={0.2}
          nodes={nodes}
          nodesConnectable={false}
          nodesDraggable={false}
          nodeTypes={nodeTypes}
        >
          <Background gap={22} size={1.2} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
    </section>
  );
};
