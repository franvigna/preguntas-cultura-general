import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DisplayMode, Version } from '@microsoft/sp-core-library';
import { type IPropertyPaneConfiguration, PropertyPaneTextField } from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';

import * as strings from 'TriviaCulturaGeneralWebPartStrings';
import { CATEGORIAS, PREGUNTAS } from '../../content/banco.generado';
import { esAdministrador } from '../../domain/reinicio';
import { RankingEnMemoria, type RankingRepositorio } from '../../infra/ranking-repo';
import { LISTA_RANKING, RankingSharePoint } from '../../infra/ranking-sharepoint';
import TriviaApp, { type TriviaAppProps } from './components/TriviaApp';

export interface ITriviaCulturaGeneralWebPartProps {
  /** Lista con una fila por persona (mejor puntaje y mejor racha). */
  listaRanking: string;
  /**
   * Emails de quienes pueden reiniciar el ranking. Se configura en el panel del web part y queda
   * guardado en la página: no va en el código porque el repositorio es público.
   */
  administradores?: string;
}

export default class TriviaCulturaGeneralWebPart extends BaseClientSideWebPart<ITriviaCulturaGeneralWebPartProps> {
  private _root: Root | undefined;
  private _repo: RankingRepositorio = new RankingEnMemoria();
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
    const lista = this.properties.listaRanking || LISTA_RANKING;
    const sp = new RankingSharePoint(this.context, lista);
    try {
      await sp.asegurarLista();
      this._repo = sp;
    } catch (e) {
      // Sin lista ni permisos para crearla: se juega igual, pero sin guardar.
      this._repo = new RankingEnMemoria();
      this._aviso = strings.AvisoSinLista.replace('{0}', lista);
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
      esAdmin: esAdministrador([user.email, user.loginName], this.properties.administradores),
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
              groupFields: [
                PropertyPaneTextField('listaRanking', { label: strings.CampoNombreLista }),
                PropertyPaneTextField('administradores', {
                  label: strings.CampoAdministradores,
                  description: strings.AyudaAdministradores,
                  multiline: true,
                }),
              ],
            },
          ],
        },
      ],
    };
  }
}
