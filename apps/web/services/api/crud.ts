import { request } from "./request";

interface CrudEndpoints {
  root: string;
  details: (id: string) => string;
}

export function createCrudService<T, Create = Partial<T>, Update = Partial<T>>(
  endpoints: CrudEndpoints,
) {
  return {
    getAll() {
      return request.get<T[]>(endpoints.root);
    },

    getById(id: string) {
      return request.get<T>(endpoints.details(id));
    },

    create(body: Create) {
      return request.post<T, Create>(
        endpoints.root,

        body,
      );
    },

    update(id: string, body: Update) {
      return request.put<T, Update>(endpoints.details(id), body);
    },

    delete(id: string) {
      return request.delete<void>(endpoints.details(id));
    },
  };
}
