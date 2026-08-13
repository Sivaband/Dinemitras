/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { PrintDocument } from '../PrintDocument';
import { EscPosRenderer } from '../EscPosRenderer';

describe('EscPosRenderer', () => {
  it('should compile document commands into raw ESC/POS control bytes', () => {
    const doc = new PrintDocument();
    doc.text('DineMitras POS', { align: 'center', bold: true })
       .divider('-')
       .cut();

    const bytes = EscPosRenderer.render(doc, '80mm');

    expect(bytes).toBeInstanceOf(Uint8Array);
    
    // Check ESC @ init sequence: 0x1B, 0x40
    expect(bytes[0]).toBe(0x1B);
    expect(bytes[1]).toBe(0x40);

    // Check Align Center sequence: 0x1B, 0x61, 0x01
    expect(bytes[2]).toBe(0x1B);
    expect(bytes[3]).toBe(0x61);
    expect(bytes[4]).toBe(0x01);

    // Check Sizing sequence: 0x1D, 0x21, 0x00
    expect(bytes[5]).toBe(0x1D);
    expect(bytes[6]).toBe(0x21);
    expect(bytes[7]).toBe(0x00);

    // Check Bold Enable sequence: 0x1B, 0x45, 0x01
    expect(bytes[8]).toBe(0x1B);
    expect(bytes[9]).toBe(0x45);
    expect(bytes[10]).toBe(0x01);

    // Convert section to string and check divider line content
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('DineMitras POS');
    expect(text).toContain('------------------------------------------------'); // 48 chars divider for 80mm
  });
});
