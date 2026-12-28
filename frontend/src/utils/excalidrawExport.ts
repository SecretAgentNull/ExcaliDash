/**
 * The pinned Excalidraw prerelease (sticky notes) replaced `exportToSvg`,
 * `exportToCanvas` and `exportToBlob` with `exportScene`. These keep the old
 * call shape so code shared with upstream stays unchanged.
 */
import type * as Excalidraw from "@excalidraw/excalidraw";

type ExportScene = typeof Excalidraw.exportScene;

export type LegacyExportOptions = {
  elements: readonly any[];
  appState?: Record<string, any>;
  files: Record<string, any> | null;
  exportPadding?: number;
  exportingFrame?: any;
  maxWidthOrHeight?: number;
  width?: number;
  height?: number;
  skipInliningFonts?: true;
};

const toScene = ({
  elements,
  appState = {},
  files,
  exportPadding,
  exportingFrame,
  maxWidthOrHeight,
  width,
  height,
  skipInliningFonts,
}: LegacyExportOptions) => ({
  data: { elements, appState, files } as any,
  config: {
    theme: appState.exportWithDarkMode ? "dark" : "light",
    canvasBackgroundColor:
      appState.exportBackground === false
        ? false
        : appState.viewBackgroundColor || "#ffffff",
    ...(exportPadding !== undefined && { padding: exportPadding }),
    ...(exportingFrame && { exportingFrame }),
    ...(maxWidthOrHeight !== undefined && { maxWidthOrHeight }),
    ...(width !== undefined && { width, height, fit: "contain" }),
    ...(skipInliningFonts && { skipInliningFonts }),
  } as any,
});

export const createLegacyExports = (exportScene: ExportScene) => ({
  exportToSvg: (options: LegacyExportOptions): Promise<SVGSVGElement> =>
    exportScene({ type: "svg", ...toScene(options) }),
  exportToCanvas: (options: LegacyExportOptions): Promise<HTMLCanvasElement> =>
    exportScene({ type: "canvas", ...toScene(options) }),
  exportToPngBlob: (options: LegacyExportOptions): Promise<Blob> =>
    exportScene({ type: "png", ...toScene(options) }) as Promise<Blob>,
});

export type LegacyExports = ReturnType<typeof createLegacyExports>;
