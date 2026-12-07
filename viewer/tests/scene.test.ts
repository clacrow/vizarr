import { afterAll, beforeAll, expect, test } from "vitest";
import { coordinateTransformationsToMatrix } from "../src/coordinate-transformations";
import { getOrderedTransformations, loadScene } from "../src/ome";
import { parse } from "../src/parsers/parse";
import { openZarrRoot } from "../src/services/http";
import { startFixtureServer } from "./fixture-server";

let origin: string;
let stop: () => Promise<void>;

beforeAll(async () => {
  const server = await startFixtureServer();
  origin = server.url;
  stop = server.close;
});

afterAll(async () => {
  await stop();
});

test("a v0.6 scene loads each image once in its first coordinate system", async () => {
  const metadata = {
    ome: {
      version: "0.6",
      scene: {
        coordinateSystems: [
          {
            name: "world",
            axes: [
              { name: "t", type: "time" },
              { name: "c", type: "channel" },
              { name: "z", type: "space" },
              { name: "y", type: "space" },
              { name: "x", type: "space" },
            ],
          },
          {
            name: "alternate",
            axes: [
              { name: "t", type: "time" },
              { name: "c", type: "channel" },
              { name: "z", type: "space" },
              { name: "y", type: "space" },
              { name: "x", type: "space" },
            ],
          },
        ],
        coordinateTransformations: [
          {
            input: { path: "image-v04.zarr", name: "default" },
            output: { name: "local" },
            type: "sequence",
            transformations: [{ type: "translation", translation: [0, 0, 0, 0, 2] }],
          },
          {
            input: { path: "image-v04.zarr", name: "default" },
            output: { name: "alternate" },
            type: "sequence",
            transformations: [{ type: "translation", translation: [0, 0, 0, 0, 10] }],
          },
          {
            input: "local",
            output: { name: "world" },
            type: "sequence",
            transformations: [{ type: "translation", translation: [0, 0, 0, 3, 0] }],
          },
        ],
      },
    },
  };

  const parsed = parse(metadata);
  expect(parsed?.type).toBe("scene");
  if (!parsed || parsed.type !== "scene") return;

  const sourceData = await loadScene(
    { source: origin },
    await openZarrRoot(`${origin}/image-v04.zarr`),
    parsed.data.scene,
  );

  expect(sourceData).toHaveLength(1);
  expect(sourceData[0].model_matrix[12]).toBe(2);
  expect(sourceData[0].model_matrix[13]).toBe(3);
});

test("v0.6 multiscales apply only transforms targeting the selected coordinate system", () => {
  const axes = [
    { name: "t", type: "time" },
    { name: "c", type: "channel" },
    { name: "z", type: "space" },
    { name: "y", type: "space" },
    { name: "x", type: "space" },
  ];
  const parsed = parse({
    ome: {
      version: "0.6",
      multiscales: [
        {
          datasets: [
            {
              path: "0",
              coordinateTransformations: [
                {
                  input: { path: "0", name: "pixels" },
                  output: { name: "local" },
                  type: "sequence",
                  transformations: [{ type: "scale", scale: [1, 1, 1, 2, 3] }],
                },
                {
                  input: { path: "0", name: "pixels" },
                  output: { name: "alternate" },
                  type: "sequence",
                  transformations: [{ type: "scale", scale: [1, 1, 1, 10, 10] }],
                },
              ],
            },
          ],
          coordinateTransformations: [
            {
              input: "local",
              output: { name: "world" },
              type: "sequence",
              transformations: [{ type: "translation", translation: [0, 0, 0, 5, 7] }],
            },
            {
              input: "world",
              output: { name: "alternate" },
              type: "sequence",
              transformations: [{ type: "translation", translation: [0, 0, 0, 50, 70] }],
            },
          ],
        },
      ],
    },
  });

  expect(parsed?.type).toBe("image");
  if (!parsed || parsed.type !== "image") return;

  const image = parsed.data as { multiscales: Ome.Multiscale[] };
  const transformations = getOrderedTransformations(image.multiscales, { name: "world", axes });
  const matrix = coordinateTransformationsToMatrix(transformations, axes);
  expect(matrix[0]).toBe(3);
  expect(matrix[5]).toBe(2);
  expect(matrix[12]).toBe(7);
  expect(matrix[13]).toBe(5);
});
