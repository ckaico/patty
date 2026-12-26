#!/usr/bin/env node
// Entry point of the bundle: starts the server on stdio, on Node or Bun.
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { server } from "./index.ts";

await server.connect(new StdioServerTransport());
