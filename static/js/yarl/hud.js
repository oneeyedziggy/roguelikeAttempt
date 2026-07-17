export const createHudSystem = ({
  width,
  getTick,
  getPlayerHp,
  getCurrentFloor,
}) => {
  const hudFieldRenderers = {
    tick: () => `Tick: ${getTick()}`,
    playerHp: () => {
      const hp = getPlayerHp();
      return `Player HP: ${typeof hp === 'number' ? hp : 'n/a'}`;
    },
    floor: () => `Floor: ${getCurrentFloor()}`,
  };

  // Kept as config so a future settings panel can reorder/toggle fields.
  const hudFieldConfig = [
    { id: 'tick', enabled: true },
    { id: 'playerHp', enabled: true },
    { id: 'floor', enabled: true },
  ];

  const collectHudInfo = () => {
    return hudFieldConfig
      .filter((field) => field.enabled)
      .map((field) => hudFieldRenderers[field.id]?.())
      .filter((line) => typeof line === 'string');
  };

  const buildHudText = () => {
    const hudCells = collectHudInfo();
    const safeCells = hudCells.length > 0 ? hudCells : [''];
    const valueCellWidths = safeCells.map((cell) => Math.max(1, cell.length));
    const baseTableWidth =
      valueCellWidths.reduce((acc, cellWidth) => acc + cellWidth + 2, 0) +
      valueCellWidths.length +
      1;
    const fillerCellWidth = Math.max(0, width - baseTableWidth - 3);
    const cellsWithFiller = [...safeCells, ''];
    const cellWidths = [...valueCellWidths, fillerCellWidth];

    const borderRow = `+${cellWidths
      .map((cellWidth) => '-'.repeat(cellWidth + 2))
      .join('+')}+`;
    const valueRow = `|${cellsWithFiller
      .map((cell, index) => ` ${cell.padEnd(cellWidths[index], ' ')} `)
      .join('|')}|`;

    return `${borderRow}\n${valueRow}\n${borderRow}\n`;
  };

  return {
    collectHudInfo,
    buildHudText,
    hudFieldConfig,
  };
};
