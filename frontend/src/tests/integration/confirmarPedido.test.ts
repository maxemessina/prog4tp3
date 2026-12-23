import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { graphql, http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { crearPedido } from "../../api/api";
import { confirmarPedido } from "../../pedidos/confirmarPedido";

const servidor = setupServer(
  http.get("/api/csrf-token", () =>
    HttpResponse.json({ token: "token-prueba" }),
  ),
);

beforeAll(() => {
  servidor.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  servidor.resetHandlers();
  vi.clearAllMocks();
});

afterAll(() => {
  servidor.close();
});

describe("confirmarPedido con GraphQL simulado", () => {
  it("envía el pedido y vacía el carrito cuando la API responde correctamente", async () => {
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

    const items = [{ productoId: 5, cantidad: 2 }];
    const vaciarCarrito = vi.fn();

    const resultado = await confirmarPedido(
      4,
      items,
      crearPedido,
      vaciarCarrito,
    );

    expect(variablesRecibidas).toEqual({
      input: {
        mesaId: 4,
        items: [{ productoId: "5", cantidad: 2 }],
      },
    });

    expect(resultado.id).toBe(3);
    expect(resultado.estado).toBe("pendiente");
    expect(resultado.total).toBe(14720);

    expect(vaciarCarrito).toHaveBeenCalledTimes(1);
  });

  it("conserva el carrito cuando GraphQL devuelve un error", async () => {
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

    const items = [{ productoId: 5, cantidad: 2 }];
    const vaciarCarrito = vi.fn();

    await expect(
      confirmarPedido(
        4,
        items,
        crearPedido,
        vaciarCarrito,
      ),
    ).rejects.toThrow("Necesitás iniciar sesión.");

    expect(vaciarCarrito).not.toHaveBeenCalled();
  });
});