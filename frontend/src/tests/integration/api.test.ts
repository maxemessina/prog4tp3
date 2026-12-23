import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { graphql, http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { PedidoItem } from "../../schemas/pedidoSchema";
import {
  crearPedido,
  obtenerPedido,
  obtenerProductos,
  obtenerUsuarioActual,
  iniciarSesion,
  cerrarSesion,
} from "../../api/api";

const servidor = setupServer(
  http.get("/api/csrf-token", () =>
    HttpResponse.json({ token: "token-prueba" }),
  ),
);

beforeAll(() => servidor.listen({ onUnhandledRequest: "error" }));
afterEach(() => servidor.resetHandlers());
afterAll(() => servidor.close());

describe("obtenerProductos", () => {
  it("consulta el catálogo mediante GraphQL y devuelve productos validados", async () => {
    let variablesRecibidas: unknown;

    servidor.use(
      graphql.query("Productos", ({ variables }) => {
        variablesRecibidas = variables;

        return HttpResponse.json({
          data: {
            productos: [
              {
                id: "19",
                tipo: "PASTELERIA",
                nombre: "Muffin de chocolate",
                precio: 2500,
                tamanio: null,
                gramosCafe: null,
                variedad: null,
              },
            ],
          },
        });
      }),
    );

    await expect(obtenerProductos()).resolves.toEqual([
      {
        id: 19,
        tipo: "pasteleria",
        nombre: "Muffin de chocolate",
        precio: 2500,
      },
    ]);
    expect(variablesRecibidas).toEqual({});
  });
  it("rechaza una respuesta GraphQL con productos inválidos", async () => {
    servidor.use(
      graphql.query("Productos", () =>
        HttpResponse.json({
          data: {
            productos: [
              {
                id: "19",
                tipo: "PASTELERIA",
                nombre: "Muffin de chocolate",
                precio: "precio inválido",
                tamanio: null,
                gramosCafe: null,
                variedad: null,
              },
            ],
          },
        }),
      ),
    );

    await expect(obtenerProductos()).rejects.toThrow();
  });
});

describe("crearPedido", () => {
  it("envía la mutación GraphQL con mesa e ítems y valida la respuesta", async () => {
    let variablesRecibidas: unknown;

    servidor.use(
      graphql.mutation("CrearPedidoMenuTP3", ({ variables }) => {
        variablesRecibidas = variables;

        return HttpResponse.json({
          data: {
            crearPedido: {
              id: "3",
              mesa: { id: "4", numero: 4 },
              estado: "PENDIENTE",
              items: [
                {
                  producto: { id: "5" },
                  cantidad: 2,
                  subtotal: 14720,
                },
              ],
              total: 14720,
            },
          },
        });
      }),
    );

    const items: PedidoItem[] = [{ productoId: 5, cantidad: 2 }];

    await expect(crearPedido(4, items)).resolves.toMatchObject({
      id: 3,
      mesaId: 4,
      items,
      estado: "pendiente",
      total: 14720,
    });

    expect(variablesRecibidas).toEqual({
      input: {
        mesaId: 4,
        items: [{ productoId: "5", cantidad: 2 }],
      },
    });
  });

  it("propaga el mensaje de error devuelto por GraphQL", async () => {
    servidor.use(
      graphql.mutation("CrearPedidoMenuTP3", () =>
        HttpResponse.json({
          errors: [
            {
              message: "Necesitás iniciar sesión.",
              extensions: { code: "UNAUTHENTICATED" },
            },
          ],
        }),
      ),
    );

    await expect(
      crearPedido(undefined, [{ productoId: 999, cantidad: 1 }]),
    ).rejects.toThrow("Necesitás iniciar sesión.");
  });
  it("rechaza una respuesta GraphQL con datos de pedido inválidos", async () => {
    servidor.use(
      graphql.mutation("CrearPedidoMenuTP3", () =>
        HttpResponse.json({
          data: {
            crearPedido: {
              id: "3",
              mesa: null,
              estado: "ESTADO_INVALIDO",
              items: [],
              total: -100,
            },
          },
        }),
      ),
    );

    await expect(
      crearPedido(undefined, [{ productoId: 5, cantidad: 1 }]),
    ).rejects.toThrow();
  });
});

describe("obtenerPedido", () => {
  it("consulta un pedido mediante GraphQL y devuelve el pedido validado", async () => {
    let variablesRecibidas: unknown;
    servidor.use(
      graphql.query("PedidoMenuTP3", ({ variables }) => {
        variablesRecibidas = variables;

        return HttpResponse.json({
          data: {
            pedido: {
              id: "3",
              mesa: { id: "4", numero: 4 },
              estado: "PENDIENTE",
              items: [
                {
                  producto: { id: "5" },
                  cantidad: 2,
                  subtotal: 14720,
                },
              ],
              total: 14720,
            },
          },
        });
      }),
    );

    await expect(obtenerPedido(3)).resolves.toMatchObject({
      id: 3,
      mesaId: 4,
      items: [{ productoId: 5, cantidad: 2 }],
      estado: "pendiente",
      total: 14720,
    });

    expect(variablesRecibidas).toEqual({ id: "3" });
  });
});

describe("autenticación", () => {
  it("consulta el usuario autenticado mediante GraphQL", async () => {
    servidor.use(
      graphql.query("YoMenuTP3", () =>
        HttpResponse.json({
          data: {
            yo: {
              id: "1",
              usuario: "cliente",
              rol: "CLIENTE",
            },
          },
        }),
      ),
    );

    await expect(obtenerUsuarioActual()).resolves.toEqual({
      id: "1",
      usuario: "cliente",
      rol: "CLIENTE",
    });
  });

  it("devuelve null cuando no hay una sesión iniciada", async () => {
    servidor.use(
      graphql.query("YoMenuTP3", () =>
        HttpResponse.json({
          data: { yo: null },
        }),
      ),
    );

    await expect(obtenerUsuarioActual()).resolves.toBeNull();
  });

  it("inicia sesión enviando usuario y contraseña mediante GraphQL", async () => {
    let variablesRecibidas: unknown;

    servidor.use(
      graphql.mutation("LoginMenuTP3", ({ variables }) => {
        variablesRecibidas = variables;

        return HttpResponse.json({
          data: {
            login: {
              id: "1",
              usuario: "cliente",
              rol: "CLIENTE",
            },
          },
        });
      }),
    );

    await expect(
      iniciarSesion("cliente", "clave-prueba"),
    ).resolves.toEqual({
      id: "1",
      usuario: "cliente",
      rol: "CLIENTE",
    });

    expect(variablesRecibidas).toEqual({
      usuario: "cliente",
      contrasena: "clave-prueba",
    });
  });

  it("rechaza una respuesta GraphQL con datos de usuario inválidos", async () => {
    servidor.use(
      graphql.mutation("LoginMenuTP3", () =>
        HttpResponse.json({
          data: {
            login: {
              id: "1",
              usuario: "cliente",
              rol: "ROL_INVALIDO",
            },
          },
        }),
      ),
    );

    await expect(
      iniciarSesion("cliente", "clave-prueba"),
    ).rejects.toThrow();
  });

  it("cierra sesión mediante GraphQL", async () => {
    servidor.use(
      graphql.mutation("LogoutMenuTP3", () =>
        HttpResponse.json({
          data: { logout: true },
        }),
      ),
    );

    await expect(cerrarSesion()).resolves.toBe(true);
  });
});
