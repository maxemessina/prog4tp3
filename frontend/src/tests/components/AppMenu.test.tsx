
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { obtenerProductos, obtenerUsuarioActual } from "../../api/api";
import App from "../../App";

vi.mock("../../api/api", () => ({
  obtenerProductos: vi.fn(),
  crearPedido: vi.fn(),
  obtenerPedido: vi.fn(),
  obtenerUsuarioActual: vi.fn(),
  iniciarSesion: vi.fn(),
  cerrarSesion: vi.fn(),
}));

const productos = [
  {
    id: 19,
    tipo: "pasteleria" as const,
    nombre: "Muffin de chocolate",
    precio: 2500,
  },
];

const cafes = [
  {
    id: 1,
    tipo: "expreso" as const,
    nombre: "Café expreso Mediano Colombia",
    tamanio: "Mediano" as const,
    gramosCafe: 27,
    variedad: {
      nombre: "Colombia" as const,
      descripcion: "Acidez media, cuerpo equilibrado y notas cítricas",
    },
    precio: 7360,
  },
];

describe("App: menú y mesa", () => {
  beforeEach(() => {
    vi.mocked(obtenerProductos).mockReset();
    window.history.replaceState({}, "", "/");
    vi.mocked(obtenerUsuarioActual).mockResolvedValue({
      id: "1",
      usuario: "cliente",
      rol: "CLIENTE",
    });
  });

  it("muestra la mesa obtenida de la URL", async () => {
    window.history.replaceState({}, "", "/?mesa=4");
    vi.mocked(obtenerProductos).mockResolvedValue(productos);

    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Mesa 4" }),
    ).toBeInTheDocument();

    expect(
      await screen.findByText("Muffin de chocolate"),
    ).toBeInTheDocument();
  });

  it("indica retiro en barra cuando la mesa no es válida", async () => {
    window.history.replaceState({}, "", "/?mesa=abc");
    vi.mocked(obtenerProductos).mockResolvedValue(productos);

    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Retiro en barra" }),
    ).toBeInTheDocument();

    expect(
      await screen.findByText("Muffin de chocolate"),
    ).toBeInTheDocument();
  });

  it("muestra un indicador accesible mientras carga el catálogo", async () => {
    vi.mocked(obtenerUsuarioActual).mockResolvedValue({
      id: "1",
      usuario: "cliente",
      rol: "CLIENTE",
    });
    vi.mocked(obtenerProductos).mockReturnValue(new Promise(() => { }));

    render(<App />);

    expect(await screen.findByText(/cargando menú/i)).toBeInTheDocument();
  });

  it("muestra el error de API y permite reintentar", async () => {
    vi.mocked(obtenerProductos)
      .mockRejectedValueOnce(new Error("API no disponible"))
      .mockResolvedValueOnce(productos);

    render(<App />);

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent("API no disponible");

    fireEvent.click(
      screen.getByRole("button", { name: /reintentar/i }),
    );

    await waitFor(() => {
      expect(
        screen.getByText("Muffin de chocolate"),
      ).toBeInTheDocument();
    });

    expect(obtenerProductos).toHaveBeenCalledTimes(2);
  });

  it("muestra el selector de café cuando hay cafés disponibles", async () => {
    vi.mocked(obtenerProductos).mockResolvedValue(cafes);

    render(<App />);

    expect(
      await screen.findByRole("heading", {
        name: "Elegí tu café",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Expreso" }),
    ).toBeInTheDocument();
  });

  it("muestra la tarjeta de pastelería con su botón para agregar", async () => {
    vi.mocked(obtenerProductos).mockResolvedValue(productos);

    render(<App />);

    expect(
      await screen.findByRole("button", { name: "Agregar" }),
    ).toBeInTheDocument();
  });
  it("consulta la sesión al iniciar la aplicación", async () => {
    vi.mocked(obtenerUsuarioActual).mockResolvedValue(null);
    vi.mocked(obtenerProductos).mockResolvedValue(productos);

    render(<App />);

    await waitFor(() => {
      expect(obtenerUsuarioActual).toHaveBeenCalled();
    });
  })
})