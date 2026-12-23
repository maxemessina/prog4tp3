import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  obtenerProductos,
  obtenerUsuarioActual,
} from "../../api/api";
import App from "../../App";

vi.mock("../../api/api", () => ({
  obtenerProductos: vi.fn(),
  crearPedido: vi.fn(),
  obtenerPedido: vi.fn(),
  obtenerUsuarioActual: vi.fn(),
  iniciarSesion: vi.fn(),
  cerrarSesion: vi.fn(),
}));

describe("App", () => {
  beforeEach(() => {
    vi.mocked(obtenerUsuarioActual).mockResolvedValue({
      id: "1",
      usuario: "cliente",
      rol: "CLIENTE",
    });

    vi.mocked(obtenerProductos).mockResolvedValue([]);
  });

  it("muestra el encabezado del menú de Cafetería Origen", async () => {
    render(<App />);

    expect(
      await screen.findByRole("heading", {
        name: "Cafetería Origen",
      }),
    ).toBeInTheDocument();
  });
});