import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DisplayMode, Version } from '@microsoft/sp-core-library';
import { type IPropertyPaneConfiguration, PropertyPaneTextField } from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';

import * as strings from 'TriviaCulturaGeneralWebPartStrings';
import { CATEGORIAS, PREGUNTAS } from '../../content/banco.generado';
import { IntentosEnMemoria, type IntentosRepositorio } from '../../infra/intentos-repo';
import { IntentosSharePoint, LISTA_INTENTOS } from '../../infra/intentos-sharepoint';
import TriviaApp, { type TriviaAppProps } from './components/TriviaApp';

export interface ITriviaCulturaGeneralWebPartProps {
  nombreLista: string;
}

export default class TriviaCulturaGeneralWebPart extends BaseClientSideWebPart<ITriviaCulturaGeneralWebPartProps> {
  private _root: Root | undefined;
  private _repo: IntentosRepositorio = new IntentosEnMemoria();
  private _aviso: string | undefined;

  protected async onInit(): Promise<void> {
    await super.onInit();
    // Limpieza de la pagina (oculta encabezado, navegacion, barra de comandos, comentarios y
    // margenes) para que la trivia se vea como una app. Solo en modo lectura: fix.css oculta la
    // barra de edicion, asi que en modo edicion no se carga y la pagina se puede editar y publicar.
    // Para editar: abrir la pagina con ?Mode=Edit.
    if (this.displayMode === DisplayMode.Read) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('../../core/ui/css/fix.css');
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('../../core/ui/css/formatWorkbench.css');
    }
    const sp = new IntentosSharePoint(this.context, this.properties.nombreLista || LISTA_INTENTOS);
    try {
      await sp.asegurarLista();
      this._repo = sp;
    } catch (e) {
      // Sin lista ni permisos para crearla: se juega igual, pero sin guardar.
      this._repo = new IntentosEnMemoria();
      this._aviso = strings.AvisoSinLista.replace('{0}', this.properties.nombreLista || LISTA_INTENTOS);
      console.warn('[Trivia] No se pudo usar la lista de SharePoint', e);
    }
  }

  public render(): void {
    const user = this.context.pageContext.user;
    const props: TriviaAppProps = {
      repo: this._repo,
      usuario: { login: user.loginName || user.email, nombre: user.displayName },
      categorias: CATEGORIAS,
      preguntas: PREGUNTAS,
      aviso: this._aviso,
    };
    if (!this._root) this._root = createRoot(this.domElement);
    this._root.render(React.createElement(TriviaApp, props));
  }

  protected onDispose(): void {
    this._root?.unmount();
    this._root = undefined;
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected get disableReactivePropertyChanges(): boolean {
    return true;
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: { description: strings.PropertyPaneDescription },
          groups: [
            {
              groupName: strings.GrupoDatos,
              groupFields: [PropertyPaneTextField('nombreLista', { label: strings.CampoNombreLista })],
            },
          ],
        },
      ],
    };
  }
}
