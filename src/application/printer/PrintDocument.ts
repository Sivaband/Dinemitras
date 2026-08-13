/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PrintTextNode {
  type: 'text';
  text: string;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  size?: 'normal' | 'double';
}

export interface PrintDividerNode {
  type: 'divider';
  char?: string;
}

export interface PrintColumn {
  text: string;
  width: number; // width in character count weight or percentage
  align?: 'left' | 'center' | 'right';
}

export interface PrintColumnsNode {
  type: 'columns';
  columns: PrintColumn[];
}

export interface PrintQrNode {
  type: 'qr';
  data: string;
}

export interface PrintBarcodeNode {
  type: 'barcode';
  data: string;
}

export interface PrintFeedNode {
  type: 'feed';
  lines: number;
}

export interface PrintCutNode {
  type: 'cut';
}

export type PrintNode =
  | PrintTextNode
  | PrintDividerNode
  | PrintColumnsNode
  | PrintQrNode
  | PrintBarcodeNode
  | PrintFeedNode
  | PrintCutNode;

export class PrintDocument {
  public readonly nodes: PrintNode[] = [];

  text(text: string, options?: Omit<PrintTextNode, 'type' | 'text'>): this {
    this.nodes.push({ type: 'text', text, ...options });
    return this;
  }

  divider(char: string = '-'): this {
    this.nodes.push({ type: 'divider', char });
    return this;
  }

  columns(columns: PrintColumn[]): this {
    this.nodes.push({ type: 'columns', columns });
    return this;
  }

  qrCode(data: string): this {
    this.nodes.push({ type: 'qr', data });
    return this;
  }

  barcode(data: string): this {
    this.nodes.push({ type: 'barcode', data });
    return this;
  }

  feed(lines: number = 1): this {
    this.nodes.push({ type: 'feed', lines });
    return this;
  }

  cut(): this {
    this.nodes.push({ type: 'cut' });
    return this;
  }

  toJSON(): any {
    return this.nodes;
  }

  static fromJSON(nodes: any[]): PrintDocument {
    const doc = new PrintDocument();
    if (Array.isArray(nodes)) {
      doc.nodes.push(...nodes);
    }
    return doc;
  }
}
