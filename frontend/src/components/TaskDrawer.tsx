import { Drawer, Select, Slider, Textarea, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { type CSSProperties, useState } from 'react';

import type { Task, TaskStatus } from '../lib/types';

import {
  useAddDecision,
  useDecisions,
  useEmployees,
  useTaskLog,
  useUpdateTask,
} from '../lib/api';
import {
  formatDate,
  formatDateFull,
  formatStamp,
  RISK_LABEL,
  RISK_VAR,
  STATUS_LABEL,
} from '../lib/format';
import { useSession } from '../lib/session';
import { useProjectData } from '../lib/useProjectData';

const STATUS_OPTIONS = (Object.keys(STATUS_LABEL) as TaskStatus[]).map(
  (value) => ({ label: STATUS_LABEL[value], value }),
);

const TaskDetails = ({ task }: { task: Task }) => {
  const { employeeId, role } = useSession();
  const { riskOf } = useProjectData();
  const { data: employees = [] } = useEmployees();
  const update = useUpdateTask();
  const decisions = useDecisions(task.id);
  const log = useTaskLog(task.id);
  const addDecision = useAddDecision(task.id);
  const [text, setText] = useState('');
  const risk = riskOf(task);
  const isManager = role === 'manager';
  const canEdit = isManager || task.assigneeId === employeeId;

  const patch = (dto: Omit<Parameters<typeof update.mutate>[0], 'id'>) =>
    update.mutate(
      { ...dto, id: task.id },
      {
        onError: (error) =>
          notifications.show({
            color: 'red',
            message: error.message,
            title: 'Не удалось сохранить',
          }),
      },
    );

  return (
    <div className="sheet-body">
      <div className="chips">
        <span className="tag" style={{ '--c': 'var(--acc)' } as CSSProperties}>
          {STATUS_LABEL[task.status]}
        </span>
        <span
          className="tag"
          style={{ '--c': RISK_VAR[risk.level] } as CSSProperties}
        >
          {RISK_LABEL[risk.level]}
        </span>
        <span className="muted">
          {task.qualificationCode} · {task.estimateHours} ч
        </span>
      </div>
      <p className="range">
        {formatDateFull(task.startDate)} — {formatDateFull(task.dueDate)}
      </p>

      {risk.findings.map((finding) => (
        <div
          className="find"
          key={finding.ruleId}
          style={
            {
              '--c': finding.advice ? 'var(--teal)' : RISK_VAR[finding.level],
            } as CSSProperties
          }
        >
          <b>
            {finding.ruleId}. {finding.name}
          </b>
          <span>{finding.message}</span>
        </div>
      ))}

      {risk.recommendation && isManager && (
        <button
          className="pill acc wide"
          disabled={update.isPending}
          onClick={() => patch({ assigneeId: risk.recommendation?.employeeId })}
          type="button"
        >
          Применить: {risk.recommendation.name}
        </button>
      )}

      <h4 className="sec-title">Управление</h4>
      <Select
        clearable
        data={employees.map((employee) => ({
          disabled: !employee.qualifications.includes(task.qualificationCode),
          label: employee.name,
          value: String(employee.id),
        }))}
        disabled={!isManager}
        label="Исполнитель"
        onChange={(value) =>
          patch({ assigneeId: value === null ? null : Number(value) })
        }
        value={task.assigneeId === null ? null : String(task.assigneeId)}
      />
      <Select
        allowDeselect={false}
        data={STATUS_OPTIONS}
        disabled={!canEdit}
        label="Статус"
        onChange={(value) => value && patch({ status: value as TaskStatus })}
        value={task.status}
      />
      <div>
        <div className="lbl">Прогресс: {task.progress}%</div>
        <Slider
          defaultValue={task.progress}
          disabled={!canEdit}
          key={`${task.id}-${task.progress}`}
          onChangeEnd={(value) => patch({ progress: value })}
          step={5}
        />
      </div>
      <TextInput
        defaultValue={task.dueDate}
        disabled={!isManager}
        key={`${task.id}-${task.dueDate}`}
        label="Срок (ГГГГ-ММ-ДД)"
        onBlur={(event) => {
          const value = event.currentTarget.value;
          if (value !== task.dueDate) patch({ dueDate: value });
        }}
      />

      <h4 className="sec-title">Проектные решения</h4>
      {decisions.data?.length === 0 && (
        <p className="muted">Решений пока нет</p>
      )}
      {decisions.data?.map((decision) => (
        <p className="decision" key={decision.id}>
          <span className="muted">{formatDate(decision.madeAt)} · </span>
          {decision.text}
        </p>
      ))}
      <Textarea
        autosize
        minRows={2}
        onChange={(event) => setText(event.currentTarget.value)}
        placeholder="Зафиксировать проектное решение"
        value={text}
      />
      <button
        className="pill wide"
        disabled={text.trim() === '' || addDecision.isPending}
        onClick={() =>
          addDecision.mutate(
            { authorId: employeeId, text },
            { onSuccess: () => setText('') },
          )
        }
        type="button"
      >
        Добавить решение
      </button>

      <h4 className="sec-title">История задачи</h4>
      <div className="hist">
        {log.data?.map((entry) => (
          <div className="hrow" key={entry.id}>
            <time>{formatStamp(entry.at)}</time>
            <span className={`lv ${entry.level}`}>{entry.level}</span>
            <span>{entry.details}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const TaskDrawer = ({
  onClose,
  taskId,
}: {
  onClose: () => void;
  taskId: null | number;
}) => {
  const { tasks } = useProjectData();
  const task = tasks.find((item) => item.id === taskId);

  return (
    <Drawer
      classNames={{
        content: 'glass-sheet',
        header: 'glass-sheet-header',
        overlay: 'glass-overlay',
        title: 'sheet-title',
      }}
      onClose={onClose}
      opened={taskId !== null}
      position="right"
      size="md"
      title={task?.name}
      transitionProps={{ duration: 320, transition: 'slide-left' }}
    >
      {task && <TaskDetails task={task} />}
    </Drawer>
  );
};
