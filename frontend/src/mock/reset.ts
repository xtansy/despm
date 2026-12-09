export const STORAGE_KEY = 'despm-demo-v1';

export const resetDemo = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } finally {
    location.reload();
  }
};
