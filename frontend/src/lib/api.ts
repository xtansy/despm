import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import type {
  Decision,
  Employee,
  EventRecord,
  LogEntry,
  Project,
  RuleInfo,
  Task,
  TaskRisk,
  UpdateTask,
  Workload,
} from './types';

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${import.meta.env.BASE_URL}api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json' },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as null | {
      message?: string;
    };
    throw new Error(body?.message ?? response.statusText);
  }
  return (await response.json()) as T;
};

export const useEmployees = () =>
  useQuery({
    queryFn: () => request<Employee[]>('/employees'),
    queryKey: ['employees'],
  });

export const useProjects = () =>
  useQuery({
    queryFn: () => request<Project[]>('/projects'),
    queryKey: ['projects'],
  });

export const useTasks = (projectId: number) =>
  useQuery({
    placeholderData: keepPreviousData,
    queryFn: () => request<Task[]>(`/tasks?projectId=${projectId}`),
    queryKey: ['tasks', projectId],
  });

export const useRisks = (projectId?: number) =>
  useQuery({
    placeholderData: keepPreviousData,
    queryFn: () =>
      request<TaskRisk[]>(
        projectId === undefined ? '/risk' : `/risk?projectId=${projectId}`,
      ),
    queryKey: ['risk', projectId ?? 'all'],
  });

export const useEvents = (projectId: number, limit = 60, enabled = true) =>
  useQuery({
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      request<EventRecord[]>(`/events?projectId=${projectId}&limit=${limit}`),
    queryKey: ['events', projectId, limit],
    refetchInterval: 4000,
  });

export const useRules = () =>
  useQuery({
    queryFn: () => request<RuleInfo[]>('/risk/rules'),
    queryKey: ['rules'],
  });

export const useWorkload = () =>
  useQuery({
    queryFn: () => request<Workload>('/workload?weeks=6'),
    queryKey: ['workload'],
  });

export const useDecisions = (taskId: number) =>
  useQuery({
    queryFn: () => request<Decision[]>(`/tasks/${taskId}/decisions`),
    queryKey: ['decisions', taskId],
  });

export const useTaskLog = (taskId: number) =>
  useQuery({
    queryFn: () => request<LogEntry[]>(`/tasks/${taskId}/log`),
    queryKey: ['log', taskId],
  });

export const useUpdateTask = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...dto }: UpdateTask & { id: number }) =>
      request<Task>(`/tasks/${id}`, {
        body: JSON.stringify(dto),
        method: 'PATCH',
      }),
    onSuccess: (_, { id }) =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['tasks'] }),
        client.invalidateQueries({ queryKey: ['risk'] }),
        client.invalidateQueries({ queryKey: ['workload'] }),
        client.invalidateQueries({ queryKey: ['log', id] }),
        client.invalidateQueries({ queryKey: ['events'] }),
      ]),
  });
};

export const useAddDecision = (taskId: number) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { authorId: null | number; text: string }) =>
      request<Decision>(`/tasks/${taskId}/decisions`, {
        body: JSON.stringify(body),
        method: 'POST',
      }),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['decisions', taskId] }),
        client.invalidateQueries({ queryKey: ['log', taskId] }),
        client.invalidateQueries({ queryKey: ['events'] }),
      ]),
  });
};
