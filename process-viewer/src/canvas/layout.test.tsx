import { render } from '@testing-library/react';
import { ReactFlowProvider } from '@xyflow/react';
import { describe, expect, it } from 'vitest';
import { parseProcess } from '../model/parseProcess';
import { ElementNode } from './ElementNode';
import { layoutProcess } from './layout';

describe('partial element sizes', () => {
  it.each([
    { size: { width: 128 }, width: 128, height: 64 },
    { size: { height: 80 }, width: 100, height: 80 },
    { size: {}, width: 100, height: 64 },
    { size: undefined, width: 100, height: 64 },
    { size: { width: 128, height: 80 }, width: 128, height: 80 }
  ])('lays out size $size with finite connector coordinates', ({ size, width, height }) => {
    const doc = parseProcess({
      id: 'partial-size',
      elements: [
        { id: 'start', type: 'RequestStart', visual: { at: { x: 40, y: 100 } }, connect: [{ id: 'in', to: 'dialog' }] },
        { id: 'dialog', type: 'DialogCall', visual: { at: { x: 200, y: 100 }, size }, connect: [{ id: 'out', to: 'gateway' }] },
        { id: 'gateway', type: 'Alternative', visual: { at: { x: 400, y: 100 } } }
      ]
    });

    const { nodes, edges } = layoutProcess(doc);
    expect(nodes.find(node => node.id === 'dialog')).toMatchObject({
      position: { x: 200 - width / 2, y: 100 - height / 2 },
      width,
      height
    });
    expect(edges.map(edge => edge.data?.points)).toEqual([
      [{ x: 56, y: 100 }, { x: 200 - width / 2, y: 100 }],
      [{ x: 200 + width / 2, y: 100 }, { x: 382, y: 100 }]
    ]);
  });

  it('resolves partial boundary sizes in the owning activity frame', () => {
    const doc = parseProcess({
      id: 'boundary-size',
      elements: [
        {
          id: 'activity',
          type: 'DialogCall',
          visual: { at: { x: 200, y: 100 }, size: { width: 128 } },
          boundaries: [{
            id: 'error',
            type: 'ErrorBoundaryEvent',
            visual: { at: { x: 240, y: 132 }, size: { height: 20 } },
            connect: [{ id: 'error-out', to: 'end' }]
          }]
        },
        { id: 'end', type: 'TaskEnd', visual: { at: { x: 400, y: 132 } } }
      ]
    });

    const { nodes, edges } = layoutProcess(doc);
    expect(nodes.find(node => node.id === 'error')).toMatchObject({
      parentId: 'activity',
      position: { x: 92, y: 54 },
      width: 24,
      height: 20
    });
    expect(edges[0]?.data?.points).toEqual([{ x: 252, y: 132 }, { x: 384, y: 132 }]);
  });

  it('renders a width-only dialog using the same default height as its layout', () => {
    const { container } = render(
      <ReactFlowProvider>
        <ElementNode
          id="dialog"
          type="processElement"
          data={{ element: { id: 'dialog', type: 'DialogCall', visual: { size: { width: 128 } } }, status: 'unchanged' }}
          width={128}
          height={64}
          positionAbsoluteX={0}
          positionAbsoluteY={0}
          zIndex={0}
          dragging={false}
          selected={false}
          selectable
          deletable={false}
          draggable={false}
          isConnectable={false}
        />
      </ReactFlowProvider>
    );

    const shape = container.querySelector('.element-node__shape');
    expect(shape).toHaveAttribute('width', '128');
    expect(shape).toHaveAttribute('height', '64');
    expect(shape?.querySelector('rect')).toHaveAttribute('height', '62');
  });
});
