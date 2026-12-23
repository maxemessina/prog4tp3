import { z } from "zod";

// Productos

const productoGraphqlSchema = z.object({
  id: z.coerce.number(),
  tipo: z.enum(["EXPRESO", "FILTRADO", "PASTELERIA"]),
  nombre: z.string(),
  tamanio: z.string().nullable(),
  gramosCafe: z.number().nullable(),
  precio: z.number(),
  variedad: z
    .object({
      nombre: z.enum(["Brasil", "Colombia", "Etiopía"]),
      descripcion: z.string(),
    })
    .nullable(),
});

export const productosGraphqlRespuestaSchema = z.object({
  productos: z.array(productoGraphqlSchema),
});

// Pedidos

const pedidoGraphqlSchema = z.object({
  id: z.string(),
  mesa: z
    .object({
      id: z.string(),
      numero: z.number(),
    })
    .nullable(),
  estado: z.enum([
    "PENDIENTE",
    "EN_PREPARACION",
    "LISTO",
    "ENTREGADO",
    "CANCELADO",
  ]),
  items: z
    .array(
      z.object({
        producto: z.object({
          id: z.string(),
        }),
        cantidad: z.number().int().positive(),
        subtotal: z.number().nonnegative(),
      }),
    )
    .min(1),
  total: z.number().nonnegative(),
});

export const crearPedidoGraphqlRespuestaSchema = z.object({
  crearPedido: pedidoGraphqlSchema,
});

export const consultarPedidoGraphqlRespuestaSchema = z.object({
  pedido: pedidoGraphqlSchema,
});

// Autenticación

const usuarioGraphqlSchema = z.object({
  id: z.string(),
  usuario: z.string(),
  rol: z.enum(["ADMIN", "BARISTA", "MOZO", "CLIENTE"]),
});

export const consultarUsuarioGraphqlRespuestaSchema = z.object({
  yo: usuarioGraphqlSchema.nullable(),
});

export const loginGraphqlRespuestaSchema = z.object({
  login: usuarioGraphqlSchema,
});

export const logoutGraphqlRespuestaSchema = z.object({
  logout: z.boolean(),
});