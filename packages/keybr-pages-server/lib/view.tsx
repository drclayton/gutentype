import { type Manifest, ManifestContext } from "@keybr/assets";
import { type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

export class View {
  constructor(readonly manifest: Manifest) {}

  renderPage(element: ReactNode): string {
    return (
      "<!DOCTYPE html>" +
      renderToStaticMarkup(
        <ManifestContext.Provider value={this.manifest}>
          {element}
        </ManifestContext.Provider>,
      )
    );
  }
}
