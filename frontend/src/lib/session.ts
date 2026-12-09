import { createContext, useContext } from 'react';

import type { Project } from './types';

export type Role = 'designer' | 'manager';

export interface Session {
  employeeId: null | number;
  openTask: (id: number) => void;
  project: Project | undefined;
  projectId: number;
  role: Role;
}

export const SessionContext = createContext<null | Session>(null);

export const useSession = (): Session => {
  const session = useContext(SessionContext);
  if (!session) throw new Error('SessionContext отсутствует');
  return session;
};
