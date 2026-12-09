import { delay, http, HttpResponse } from 'msw';

import * as service from './service';

const api = (path: string): string => `${import.meta.env.BASE_URL}api${path}`;

const LATENCY_MS = 60;

const parseId = (value: readonly string[] | string | undefined): number => {
  const id = Number(Array.isArray(value) ? value[0] : value);
  if (!Number.isInteger(id))
    throw new service.HttpError(
      400,
      'Validation failed (numeric string is expected)',
    );
  return id;
};

const optionalNumber = (value: null | string): number | undefined =>
  value === null ? undefined : Number(value);

const readBody = async (request: Request): Promise<Record<string, unknown>> => {
  try {
    const body: unknown = await request.json();
    return typeof body === 'object' && body !== null
      ? (body as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
};

const handle = async (
  run: () => Promise<unknown> | unknown,
  status = 200,
): Promise<Response> => {
  await delay(LATENCY_MS);
  try {
    return HttpResponse.json((await run()) as null | object, { status });
  } catch (error) {
    if (error instanceof service.HttpError) {
      const names: Record<number, string> = {
        400: 'Bad Request',
        404: 'Not Found',
        422: 'Unprocessable Entity',
      };
      return HttpResponse.json(
        {
          error: names[error.status],
          message: error.message,
          statusCode: error.status,
        },
        { status: error.status },
      );
    }
    throw error;
  }
};

export const handlers = [
  http.get(api('/employees'), () => handle(() => service.employees())),
  http.get(api('/projects'), () => handle(() => service.projects())),
  http.get(api('/tasks'), ({ request }) =>
    handle(() =>
      service.tasks(
        optionalNumber(new URL(request.url).searchParams.get('projectId')),
      ),
    ),
  ),
  http.get(api('/tasks/:id'), ({ params }) =>
    handle(() => service.task(parseId(params.id))),
  ),
  http.get(api('/tasks/:id/decisions'), ({ params }) =>
    handle(() => service.decisions(parseId(params.id))),
  ),
  http.get(api('/tasks/:id/log'), ({ params }) =>
    handle(() => service.taskLog(parseId(params.id))),
  ),
  http.post(api('/tasks/:id/decisions'), ({ params, request }) =>
    handle(async () => {
      const body = await readBody(request);
      return service.addDecision(parseId(params.id), body.text, body.authorId);
    }, 201),
  ),
  http.patch(api('/tasks/:id'), ({ params, request }) =>
    handle(async () =>
      service.updateTask(
        parseId(params.id),
        (await readBody(request)) as service.UpdateTaskDto,
      ),
    ),
  ),
  http.get(api('/risk'), ({ request }) => {
    const query = new URL(request.url).searchParams;
    return handle(() =>
      service.risks(
        optionalNumber(query.get('projectId')),
        query.get('today') ?? undefined,
      ),
    );
  }),
  http.get(api('/risk/rules'), () => handle(() => service.rules())),
  http.get(api('/workload'), ({ request }) => {
    const query = new URL(request.url).searchParams;
    return handle(() =>
      service.workload(
        query.get('weeks') ?? undefined,
        query.get('today') ?? undefined,
      ),
    );
  }),
  http.get(api('/events'), ({ request }) => {
    const query = new URL(request.url).searchParams;
    return handle(() =>
      service.events(
        optionalNumber(query.get('projectId')),
        query.get('limit') ?? undefined,
      ),
    );
  }),
];
