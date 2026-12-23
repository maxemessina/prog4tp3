import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Login } from "../../components/Login";

describe("Login", () => {
    it("permite ingresar usuario y contraseña e iniciar sesión", async () => {
        const onLogin = vi.fn().mockResolvedValue(undefined);

        render(<Login onLogin={onLogin} />);

        fireEvent.change(screen.getByLabelText(/usuario/i), {
            target: { value: "cliente" },
        });

        fireEvent.change(screen.getByLabelText(/contraseña/i), {
            target: { value: "clave-prueba" },
        });

        fireEvent.click(
            screen.getByRole("button", { name: /iniciar sesión/i }),
        );

        await waitFor(() => {
            expect(onLogin).toHaveBeenCalledWith("cliente", "clave-prueba");
        });
    });

    it("muestra el error cuando falla el inicio de sesión", async () => {
        const onLogin = vi.fn().mockRejectedValue(
            new Error("Credenciales incorrectas"),
        );

        render(<Login onLogin={onLogin} />);

        fireEvent.change(screen.getByLabelText(/usuario/i), {
            target: { value: "cliente" },
        });

        fireEvent.change(screen.getByLabelText(/contraseña/i), {
            target: { value: "incorrecta" },
        });

        fireEvent.click(
            screen.getByRole("button", { name: /iniciar sesión/i }),
        );

        expect(
            await screen.findByRole("alert"),
        ).toHaveTextContent("Credenciales incorrectas");
    });
    it("conserva usuario y contraseña cuando falla el inicio de sesión", async () => {
        const onLogin = vi.fn().mockRejectedValue(
            new Error("Credenciales incorrectas"),
        );

        render(<Login onLogin={onLogin} />);

        const usuario = screen.getByLabelText(/usuario/i);
        const contrasena = screen.getByLabelText(/contraseña/i);

        fireEvent.change(usuario, {
            target: { value: "cliente" },
        });

        fireEvent.change(contrasena, {
            target: { value: "clave-incorrecta" },
        });

        fireEvent.click(
            screen.getByRole("button", { name: /iniciar sesión/i }),
        );

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Credenciales incorrectas",
        );

        expect(usuario).toHaveValue("cliente");
        expect(contrasena).toHaveValue("clave-incorrecta");
    });
});