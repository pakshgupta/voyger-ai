import type { ToolRegistry } from '../../registory/tool.registory';
import type { AITool } from '../../tools/tool.interface';
import type { ToolExecutionService } from '../../tools/tool-execution.service';
import { ToolValidationRegistry } from '../../tools/tool-validation.registry';
import { LangChainToolAdapter } from './langchain-tool.adapter';

const fakeTool = (name: string): AITool => ({
  definition: { name, description: `${name} tool` },
  execute: jest.fn(),
});

describe('LangChainToolAdapter', () => {
  const execute = jest.fn();
  const registry = {
    list: () => [
      fakeTool('trip'),
      fakeTool('weather'),
      fakeTool('unvalidated'),
    ],
  } as unknown as ToolRegistry;
  const adapter = new LangChainToolAdapter(
    registry,
    new ToolValidationRegistry(),
    { execute } as unknown as ToolExecutionService,
  );

  beforeEach(() => execute.mockReset());

  it('exposes only tools that have an input schema', () => {
    const tools = adapter.createTools('u1');

    expect(tools.map((tool) => tool.name)).toEqual(['trip', 'weather']);
    expect(tools[0].description).toBe('trip tool');
  });

  it('can restrict the exposed tools', () => {
    expect(adapter.createTools('u1', ['weather']).map((t) => t.name)).toEqual([
      'weather',
    ]);
  });

  it('executes through ToolExecutionService as the given user', async () => {
    execute.mockResolvedValue({ trips: [1, 2] });
    const [trip] = adapter.createTools('u1');

    const output: unknown = await trip.invoke({ action: 'list' });

    expect(execute).toHaveBeenCalledWith('trip', 'u1', { action: 'list' });
    expect(output).toBe('{"trips":[1,2]}');
  });

  it('rejects input that does not match the schema before executing', async () => {
    const [trip] = adapter.createTools('u1');

    await expect(trip.invoke({ action: 'delete' })).rejects.toThrow();
    expect(execute).not.toHaveBeenCalled();
  });

  it('propagates execution errors so the loop can report them', async () => {
    execute.mockRejectedValue(new Error('timeout'));
    const [trip] = adapter.createTools('u1');

    await expect(trip.invoke({ action: 'list' })).rejects.toThrow('timeout');
  });
});
