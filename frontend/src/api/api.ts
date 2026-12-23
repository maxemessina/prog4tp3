
import {
  pedidoSchema,
  type Pedido,
  type PedidoItem,
} from "../schemas/pedidoSchema";
import {
  productosSchema,
  type Producto,
} from "../schemas/productoSchema";
import {
  productosGraphqlRespuestaSchema,
  crearPedidoGraphqlRespuestaSchema,
  consultarPedidoGraphqlRespuestaSchema,
  consultarUsuarioGraphqlRespuestaSchema,
  loginGraphqlRespuestaSchema,
  logoutGraphqlRespuestaSchema,
} from "../schemas/graphqlSchema";

declare global {
  interface Window {
    consultar: (
      operacion: string,
      variables?: Record<string, unknown>,
    ) => Promise<unknown>;
  }
}

const consultaProductos = `
  query Productos {
    productos {
      id
      tipo
      nombre
      tamanio
      gramosCafe
      precio
      variedad {
        nombre
        descripcion
      }
    }
  }
`;

export async function obtenerProductos(): Promise<Producto[]> {
  const respuesta = await window.consultar(consultaProductos, {});
  const datos = productosGraphqlRespuestaSchema.parse(respuesta);

  const productosNormalizados = datos.productos.map((producto) => ({
    id: producto.id,
    tipo: producto.tipo.toLowerCase(),
    nombre: producto.nombre,
    precio: producto.precio,
    ...(producto.tipo === "PASTELERIA"
      ? {}
      : {
        tamanio: producto.tamanio,
        gramosCafe: producto.gramosCafe,
        variedad: producto.variedad,
      }),
  }));

  return productosSchema.parse(productosNormalizados);
}

const mutacionCrearPedido = `
  mutation CrearPedidoMenuTP3($input: NuevoPedidoInput!) {
    crearPedido(input: $input) {
      id
      mesa {
        id
        numero
      }
      estado
      items {
        producto {
          id
        }
        cantidad
        subtotal
      }
      total
    }
  }
`;

export async function crearPedido(
  mesaId: number | undefined,
  items: PedidoItem[],
): Promise<Pedido> {
  const input = {
    ...(mesaId === undefined ? {} : { mesaId }),
    items: items.map((item) => ({
      productoId: String(item.productoId),
      cantidad: item.cantidad,
    })),
  };

  const respuesta = await window.consultar(mutacionCrearPedido, { input });

  const datos = crearPedidoGraphqlRespuestaSchema.parse(respuesta);

  const pedido = datos.crearPedido;

  return pedidoSchema.parse({
    id: Number(pedido.id),
    ...(pedido.mesa === null
      ? {}
      : { mesaId: Number(pedido.mesa.id) }),
    items: pedido.items.map((item) => ({
      productoId: Number(item.producto.id),
      cantidad: item.cantidad,
    })),
    estado: pedido.estado.toLowerCase(),
    total: pedido.total,
  });
}

const consultaPedido = `
  query PedidoMenuTP3($id: ID!) {
    pedido(id: $id) {
      id
      mesa {
        id
        numero
      }
      estado
      items {
        producto {
          id
        }
        cantidad
        subtotal
      }
      total
    }
  }
`;

export async function obtenerPedido(id: number): Promise<Pedido> {
  const respuesta = await window.consultar(consultaPedido, {
    id: String(id),
  });

  const datos = consultarPedidoGraphqlRespuestaSchema.parse(respuesta);

  const pedido = datos.pedido;

  return pedidoSchema.parse({
    id: Number(pedido.id),
    ...(pedido.mesa === null
      ? {}
      : { mesaId: Number(pedido.mesa.id) }),
    items: pedido.items.map((item) => ({
      productoId: Number(item.producto.id),
      cantidad: item.cantidad,
    })),
    estado: pedido.estado.toLowerCase(),
    total: pedido.total,
  });
}

export type Usuario = {
  id: string;
  usuario: string;
  rol: "ADMIN" | "BARISTA" | "MOZO" | "CLIENTE";
};

const consultaYo = `
  query YoMenuTP3 {
    yo {
      id
      usuario
      rol
    }
  }
`;

const mutacionLogin = `
  mutation LoginMenuTP3($usuario: String!, $contrasena: String!) {
    login(usuario: $usuario, contrasena: $contrasena) {
      id
      usuario
      rol
    }
  }
`;

const mutacionLogout = `
  mutation LogoutMenuTP3 {
    logout
  }
`;

export async function obtenerUsuarioActual(): Promise<Usuario | null> {
  const respuesta = await window.consultar(consultaYo, {});

  const datos = consultarUsuarioGraphqlRespuestaSchema.parse(respuesta);

  return datos.yo;
}

export async function iniciarSesion(
  usuario: string,
  contrasena: string,
): Promise<Usuario> {
  const respuesta = await window.consultar(mutacionLogin, {
    usuario,
    contrasena,
  });

  const datos = loginGraphqlRespuestaSchema.parse(respuesta);

  return datos.login;
}

export async function cerrarSesion(): Promise<boolean> {
  const respuesta = await window.consultar(mutacionLogout, {});

  const datos = logoutGraphqlRespuestaSchema.parse(respuesta);

  return datos.logout;
}