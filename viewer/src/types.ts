declare namespace Ome {
  type Version = "0.1" | "0.2" | "0.3" | "0.4" | "0.5" | "0.6" | "0.6.dev3";

  interface Channel {
    active: boolean;
    coefficient: number;
    color: string;
    family: string;
    inverted: boolean;
    label?: string;
    window: {
      end: number;
      max?: number;
      min?: number;
      start: number;
    };
  }

  interface Omero {
    id: number;
    name?: string;
    version: Version;
    channels: Channel[];
    rdefs: {
      defaultT?: number;
      defaultZ?: number;
      model: "color" | "greyscale";
    };
  }

  interface Axis {
    name: string;
    type?: string;
    unit?: string;
  }

  interface CoordinateSystem {
    name: string;
    axes: Axis[];
  }

  type TransformationMetadata = {
    input?: string;
    output?: string;
  };

  type CoordinateSystemReference = string | { name: string };

  type SceneInputReference = string | { path: string; name: string };

  type CoordinateTransformationMapping = {
    input: SceneInputReference;
    output: CoordinateSystemReference;
    type: string;
    transformations: CoordinateTransformationType[];
  };

  interface Scene {
    coordinateTransformations: CoordinateTransformationMapping[];
    coordinateSystems?: CoordinateSystem[];
  }

  // TODO
  //Once parsing and transforming is set up, it should be possible to significantly simplify these types
  type IdentityTransformation = { type: "identity" };
  type ScaleTransformation = { type: "scale"; scale: Array<number> };
  type TranslationTranformation = { type: "translation"; translation: Array<number> };
  type SequenceTransformation = {
    type: "sequence";
    transformations: Array<CoordinateTransformationType>;
  };
  type RotationTransformation = { type: "rotation"; rotation: Array<Array<number>> };
  type AffineTransformation = { type: "affine"; affine: Array<Array<number>> };

  type CoordinateTransformationType =
    | IdentityTransformation
    | ScaleTransformation
    | TranslationTranformation
    | SequenceTransformation
    | RotationTransformation
    | AffineTransformation;

  type CoordinateTransformation =
    | (TransformationMetadata & CoordinateTransformationType)
    | CoordinateTransformationMapping;

  type SceneCoordinateTransformation = CoordinateTransformationMapping;

  interface Dataset {
    path: string;
    coordinateTransformations?: Array<CoordinateTransformation>;
  }

  interface Multiscale {
    datasets: Array<Dataset>;
    version?: string;
    coordinateSystems?: CoordinateSystem[];
    selectedCoordinateSystem: string;
    coordinateTransformations?: CoordinateTransformation[];
  }

  interface Bioformats2rawlayout {
    "bioformats2raw.layout": 3;
    plate?: Plate;
  }

  interface Acquisition {
    id: number;
    name?: string;
    maximumfieldcount?: number;
    description?: string;
    starttime?: number | Date;
    endtime?: number | Date;
    /**
     * @deprecated
     */
    path?: string;
  }

  interface Plate {
    acquisitions?: Acquisition[];
    columns: { name: string }[];
    field_count?: number;
    name?: string;
    rows: { name: string }[];
    version?: Version;
    wells: { path: string; rowIndex?: number; columnIndex?: number }[];
  }

  interface Well {
    images: { path: string; acquisition?: number }[];
    version?: Version;
  }

  interface ImageLabel {
    version: Version;
    colors?: Array<{
      "label-value": number;
      rgba: [r: number, g: number, b: number, a: number];
    }>;
    properties?: Array<{
      "label-value": number;
      "omero:roiId": number;
      "omero:shapeId": number;
    }>;
    /** Location of source image */
    source: {
      image: string;
    };
  }

  interface ImageLabelsList {
    labels: string[];
  }

  interface LabelImage {
    multiscales: Multiscale[];
    "image-label": ImageLabel;
  }

  type Attrs =
    | { multiscales: Multiscale[] }
    | { omero: Omero; multiscales: Multiscale[] }
    | { plate: Plate }
    | { well: Well }
    | { "image-label": ImageLabel; multiscales: Multiscale[] };
}
