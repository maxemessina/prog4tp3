import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const rutaClienteGraphql = resolve(
  process.cwd(),
  "../../../Prog IV TrabajoPromocion/prog4promo/src/public/js/graphql.js",
);

const clienteGraphql = readFileSync(rutaClienteGraphql, "utf8");

window.eval(clienteGraphql);

afterEach(() => {
  cleanup();
});