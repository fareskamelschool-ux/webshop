import typechecksPlugin from "@hboictcloud/vite-plugin-typechecks";
import { cpSync, existsSync } from "fs";
import { globSync } from "glob";
import { resolve } from "path";
import { defineConfig, loadEnv } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig(config => {
    // Gather all entry points
    const input: Record<string, string> = {};

    const htmlFiles: string[] = globSync("wwwroot/**/*.html");

    htmlFiles.forEach((e: string, i: number) => {
        input[`app_${i}`] = resolve(e);
    });

    // Gather all environment variables
    const defines: Record<string, string> = loadEnv(config.mode, process.cwd(), "VITE");

    // BUGFIX: Vite assumes al defines are objects by default
    for (const define of Object.entries(defines)) {
        defines[define[0]] = JSON.stringify(define[1]);
    }

    return {
        base: "./",
        root: "wwwroot",
        appType: "mpa",
        resolve: {
            alias: {
                "/src": resolve(__dirname, "./src"),
            },
        },
        build: {
            sourcemap: true,
            rollupOptions: {
                input: input,
            },
            outDir: resolve(__dirname, "../../dist/web"),
            emptyOutDir: true,
        },
        esbuild: {
            supported: {
                "top-level-await": true,
            },
        },
        plugins: [
            tsconfigPaths(),
            typechecksPlugin({
                rootDirectory: __dirname,
                tsConfigPath: "./tsconfig.json",
                includePatterns: [
                    "./global.d.ts",
                    "./src/**/*.ts",
                    "../shared/**/*.ts",
                ],
                lintOnBuild: true,
                lintOnWatchDelay: 200,
            }),
            {
                name: "copy-static-assets",
                closeBundle: (): void => {
                    const source: string = resolve(__dirname, "wwwroot/assets/images");
                    const destination: string = resolve(__dirname, "../../dist/web/assets/images");

                    if (!existsSync(source)) {
                        return;
                    }

                    cpSync(source, destination, { recursive: true, force: true });
                },
            },
        ],
        define: defines,
        server: {
            strictPort: true,
            port: 3000,
            proxy: {
                "/api": {
                    target: "http://localhost:3001",
                    changeOrigin: true,
                    rewrite: (path: string): string => path.replace(/^\/api/, ""),
                },
            },
        },
        preview: {
            strictPort: true,
            port: 3000,
        },
    };
});
