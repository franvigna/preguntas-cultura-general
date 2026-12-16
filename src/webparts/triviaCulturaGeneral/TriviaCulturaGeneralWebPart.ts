import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Version } from '@microsoft/sp-core-library';
import { type IPropertyPaneConfiguration, PropertyPaneSlider, PropertyPaneTextField } from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';

import * as strings from 'TriviaCulturaGeneralWebPartStrings';
import { CATEGORIAS, PREGUNTAS } from '../../content/banco.generado';
import { CONFIG_EQUIPO_DEFECTO, type ConfigEquipo } from '../../domain/equipo';
import { IntentosEnMemoria, type IntentosRepositorio } from '../../infra/intentos-repo';
import { IntentosSharePoint, LISTA_INTENTOS } from '../../infra/intentos-sharepoint';
import TriviaApp, { type TriviaAppProps } from './components/TriviaApp';

export interface ITriviaCulturaGeneralWebPartProps {
  nombreLista: string;
  pesoOpciones: number;
  rondas: number;
  minimoRespondidas: number;
}

export default class TriviaCulturaGeneralWebPart extends BaseClientSideWebPart<ITriviaCulturaGeneralWebPartProps> {
  private _root: Root | undefined;
  private _repo: IntentosRepositorio = new IntentosEnMemoria();
  private _aviso: string | undefined;

  protected async onInit(): Promise<void> {
    await super.onInit();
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

  private _config(): ConfigEquipo {
    const p = this.properties;
    return {
      ...CONFIG_EQUIPO_DEFECTO,
      pesoOpciones: typeof p.pesoOpciones === 'number' ? p.pesoOpciones / 100 : CONFIG_EQUIPO_DEFECTO.pesoOpciones,
      rondas: p.rondas || CONFIG_EQUIPO_DEFECTO.rondas,
      minimoRespondidas: p.minimoRespondidas || CONFIG_EQUIPO_DEFECTO.minimoRespondidas,
    };
  }

  public render(): void {
    const user = this.context.pageContext.user;
    const props: TriviaAppProps = {
      repo: this._repo,
      usuario: { login: user.loginName || user.email, nombre: user.displayName },
      categorias: CATEGORIAS,
      preguntas: PREGUNTAS,
      config: this._config(),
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
            {
              groupName: strings.GrupoEquipo,
              groupFields: [
                PropertyPaneSlider('pesoOpciones', { label: strings.CampoPesoOpciones, min: 0, max: 100, step: 10 }),
                PropertyPaneSlider('rondas', { label: strings.CampoRondas, min: 3, max: 30, step: 1 }),
                PropertyPaneSlider('minimoRespondidas', { label: strings.CampoMinimo, min: 5, max: 60, step: 5 }),
              ],
            },
          ],
        },
      ],
    };
  }
}
