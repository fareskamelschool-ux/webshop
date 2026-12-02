/* eslint-disable @typescript-eslint/typedef */
import typechecksPlugin from "@hboictcloud/esbuild-plugin-typechecks";
import { typecheckPlugin as interfacesTypecheckPlugin } from "@hboictcloud/typechecks-plugin-interfaces";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import("@hboictcloud/esbuild-plugin-typechecks").Options} */
const typecheckOptions = {
    rootDirectory: __dirname,
    tsConfigPath: "./tsconfig.json",
    includePatterns: ["./global.d.ts", "./src/**/*.ts", "../shared/**/*.ts"],
    throwOnError: false,
    plugins: [
        interfacesTypecheckPlugin({
            metadataFilePath: "./src/metadata.generated.ts",
        }),
    ],
};

/** @type {import("@hboictcloud/esbuild-scripts").Options} */
const options = {
    entryPoints: ["./src/index.ts"],
    target: "node22",
    watchOptions: {
        outfile: "./temp/index.js",
        plugins: [typechecksPlugin(typecheckOptions)],
    },
    buildOptions: {
        outfile: "../../dist/api/index.js",
        plugins: [
            typechecksPlugin({
                ...typecheckOptions,
                throwOnError: true,
            }),
        ],
    },
};

export default options;
