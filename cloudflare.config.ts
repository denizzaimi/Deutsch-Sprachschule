import { bindings, defineConfig } from "cf/config";

export default defineConfig(() => ({
	worker: {
		name: "deutsch-sprachschule",
		compatibilityDate: "2026-11-01",
		env: {
			DB: bindings.d1({ name: "deutsch-db" }),
			ADMIN_PASSWORD: bindings.secret(),
			SESSION_SECRET: bindings.secret(),
		},
	},
}));
