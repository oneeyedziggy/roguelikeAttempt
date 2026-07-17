export const resolveAttack = ({ attackerEntity, targetEntity }) => {
  const attackerAttack =
    typeof attackerEntity?.getAttack === 'function'
      ? attackerEntity.getAttack()
      : 0;
  const attackerArmor =
    typeof attackerEntity?.getArmor === 'function'
      ? attackerEntity.getArmor()
      : 0;
  const attackerHpBefore =
    typeof attackerEntity?.hp === 'number' ? attackerEntity.hp : undefined;

  const targetArmor =
    typeof targetEntity?.getArmor === 'function' ? targetEntity.getArmor() : 0;
  const targetAttack =
    typeof targetEntity?.getAttack === 'function'
      ? targetEntity.getAttack()
      : 0;
  const targetHpBefore =
    typeof targetEntity?.hp === 'number' ? targetEntity.hp : 0;

  const damage = Math.max(0, attackerAttack - targetArmor);
  targetEntity.hp -= damage;

  return {
    attackerName: attackerEntity?.name || 'player',
    attackerAttack,
    attackerArmor,
    attackerHpBefore,
    targetName: targetEntity?.name || 'monster',
    targetAttack,
    targetArmor,
    targetHpBefore,
    targetHpAfter: targetEntity.hp,
    damage,
  };
};

export const formatCombatDebug = (result) => {
  return `[combat: debug] ${result.attackerName} hp:${result.attackerHpBefore ?? 'n/a'} defence:${result.attackerArmor} attack:${result.attackerAttack} | ${result.targetName} hp:${result.targetHpBefore}->${result.targetHpAfter} defence:${result.targetArmor} attack:${result.targetAttack}`;
};

export const formatCombatHit = (result) => {
  return `${result.attackerName} hits ${result.targetName} for ${result.damage} damage`;
};

export const getCombatSpeed = (entity, fallbackSpeed = 0) => {
  if (typeof entity?.getSpeed === 'function') {
    return entity.getSpeed();
  }
  if (typeof entity?.speed === 'number') {
    return entity.speed;
  }
  return fallbackSpeed;
};

export const isAdjacentPointToPoint = (pointA, pointB) => {
  return Math.abs(pointA.x - pointB.x) + Math.abs(pointA.y - pointB.y) === 1;
};

export const logCombatResult = (combatResult) => {
  console.log(formatCombatDebug(combatResult));
  console.log(formatCombatHit(combatResult));
};

export const applyPlayerRegen = (playerEntity) => {
  const maxHp =
    typeof playerEntity.maxHP === 'number' ? playerEntity.maxHP : 100;
  const regenPerTick =
    typeof playerEntity.regen === 'number' ? playerEntity.regen : 0;
  const currentRegenBuffer =
    typeof playerEntity.regenBuffer === 'number' ? playerEntity.regenBuffer : 0;
  const totalRegen = currentRegenBuffer + regenPerTick;
  const wholeRegen = Math.floor(totalRegen);

  playerEntity.regenBuffer = totalRegen - wholeRegen;
  playerEntity.hp = Math.min(maxHp, playerEntity.hp + wholeRegen);
};
