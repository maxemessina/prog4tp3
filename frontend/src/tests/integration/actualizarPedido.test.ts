
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";
import { graphql, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { obtenerPedido } from "../../api/api";
import { actualizarPedido } from "../../pedidos/actualizarPedido";

const servidor = setupServer();

beforeAll(() => {
  servidor.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  servidor.resetHandlers();
});

afterAll(() => {
  servidor.close();
});

describe("actualizarPedido con MSW", () => {
  it("consulta el pedido por su ID y devuelve su estado actualizado", async () => {

    servidor.use(
      graphql.query("PedidoMenuTP3", () => {
        return HttpResponse.json({
          data: {
            pedido: {
              id: "3",
              mesa: { id: "4", numero: 4 },
              estado: "EN_PREPARACION",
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

    const resultado = await actualizarPedido(3, obtenerPedido);

    expect(resultado.id).toBe(3);
    expect(resultado.estado).toBe("en_preparacion");
    expect(resultado.total).toBe(14720);
  });

  it("comunica un error cuando no se encuentra el pedido", async () => {
  servidor.use(
    graphql.query("PedidoMenuTP3", () => {
      return HttpResponse.json({
        errors: [
          {
            message: "Pedido no encontrado.",
          },
        ],
      });
    }),
  );

  await expect(
    actualizarPedido(99, obtenerPedido),
  ).rejects.toThrow("Pedido no encontrado.");
});
})