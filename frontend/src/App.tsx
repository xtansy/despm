import { useMantineColorScheme } from '@mantine/core';
import { useLocalStorage } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { EventsSheet } from './components/EventsSheet';
import {
  DashIcon,
  GanttIcon,
  GraphIcon,
  LoadIcon,
  RulesIcon,
} from './components/Icons';
import { LensDefs } from './components/LensDefs';
import { Segmented } from './components/Segmented';
import { TabBar, type TabItem } from './components/TabBar';
import { TaskDrawer } from './components/TaskDrawer';
import { ViewStage } from './components/ViewStage';
import { useEmployees, useProjects } from './lib/api';
import { formatDateFull } from './lib/format';
import { type Role, SessionContext } from './lib/session';
import { resetDemo } from './mock/reset';
import { DashboardView } from './views/DashboardView';
import { GanttView } from './views/GanttView';
import { GraphView } from './views/GraphView';
import { LoadView } from './views/LoadView';
import { RulesView } from './views/RulesView';

const MANAGER_TABS: TabItem[] = [
  { icon: <DashIcon />, id: 'dash', label: 'Панель' },
  { icon: <GraphIcon />, id: 'graph', label: 'Граф' },
  { icon: <GanttIcon />, id: 'gantt', label: 'Гант' },
  { icon: <LoadIcon />, id: 'load', label: 'Загрузка' },
  { icon: <RulesIcon />, id: 'rules', label: 'СППР' },
];

const DESIGNER_TABS = MANAGER_TABS.slice(0, 3);

const ROLE_OPTIONS: { label: string; value: Role }[] = [
  { label: 'Руководитель', value: 'manager' },
  { label: 'Конструктор', value: 'designer' },
];

export const App = () => {
  const projects = useProjects();
  const employees = useEmployees();
  const queryClient = useQueryClient();
  const { toggleColorScheme } = useMantineColorScheme();
  const [role, setRole] = useLocalStorage<Role>({
    defaultValue: 'manager',
    key: 'despm-role',
  });
  const [designerId, setDesignerId] = useLocalStorage<number>({
    defaultValue: 0,
    key: 'despm-designer',
  });
  const [projectValue, setProjectValue] = useState<null | number>(null);
  const [tab, setTab] = useState('dash');
  const [openTaskId, setOpenTaskId] = useState<null | number>(null);
  const [eventsOpen, setEventsOpen] = useState(false);

  const project =
    projects.data?.find((item) => item.id === projectValue) ??
    projects.data?.[0];
  const projectId = project?.id ?? 0;
  const employeeId =
    role === 'designer'
      ? Number(designerId) || (employees.data?.[0]?.id ?? null)
      : null;
  const tabs = role === 'manager' ? MANAGER_TABS : DESIGNER_TABS;
  const activeTab = tabs.some((item) => item.id === tab) ? tab : tabs[0].id;

  const session = useMemo(
    () => ({ employeeId, openTask: setOpenTaskId, project, projectId, role }),
    [employeeId, project, projectId, role],
  );

  const views = useMemo(
    () => [
      {
        id: 'dash',
        node: <DashboardView onExpandEvents={() => setEventsOpen(true)} />,
      },
      { id: 'graph', node: <GraphView /> },
      { id: 'gantt', node: <GanttView /> },
      ...(role === 'manager'
        ? [
            { id: 'load', node: <LoadView /> },
            { id: 'rules', node: <RulesView /> },
          ]
        : []),
    ],
    [role],
  );

  if (!projects.data || !employees.data || !project) return null;

  return (
    <SessionContext.Provider value={session}>
      <LensDefs />
      <div className="app">
        <header className="glass tool">
          <span className="t">
            <select
              aria-label="Проект"
              className="project-select"
              onChange={(event) => setProjectValue(Number(event.target.value))}
              value={project.id}
            >
              {projects.data.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <small>срок проекта {formatDateFull(project.deadline)}</small>
          </span>
          <div className="sp" />
          {role === 'designer' && (
            <select
              aria-label="Сотрудник"
              className="pill sel"
              onChange={(event) => setDesignerId(Number(event.target.value))}
              value={employeeId ?? ''}
            >
              {employees.data.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                </option>
              ))}
            </select>
          )}
          <Segmented<Role>
            onChange={setRole}
            options={ROLE_OPTIONS}
            value={role}
          />
          {import.meta.env.VITE_DEMO && (
            <button className="pill" onClick={resetDemo} type="button">
              Сбросить демо
            </button>
          )}
          <button
            aria-label="Сменить тему"
            className="pill round"
            onClick={() => toggleColorScheme()}
            type="button"
          >
            ◐
          </button>
          {role === 'manager' && (
            <button
              className="pill acc"
              onClick={() => {
                void queryClient.invalidateQueries({ queryKey: ['risk'] });
                void queryClient.invalidateQueries({ queryKey: ['workload'] });
                notifications.show({
                  color: 'blue',
                  message: 'Риски и загрузка пересчитаны',
                  title: 'СППР',
                });
              }}
              type="button"
            >
              Пересчитать риски
            </button>
          )}
        </header>
        <ViewStage active={activeTab} views={views} />
      </div>
      <TabBar items={tabs} onChange={setTab} value={activeTab} />
      <TaskDrawer onClose={() => setOpenTaskId(null)} taskId={openTaskId} />
      <EventsSheet onClose={() => setEventsOpen(false)} opened={eventsOpen} />
    </SessionContext.Provider>
  );
};
