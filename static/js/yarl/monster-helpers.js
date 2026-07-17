import { floorPointProps } from './constants.js';
import {
  getCombatSpeed,
  isAdjacentPointToPoint,
  logCombatResult,
  resolveAttack,
} from './combat.js';

const readFloorPoint = ({
  getFloorPoint,
  map,
  x,
  y,
  floor = map?.currentFloor,
}) => {
  return map ? getFloorPoint(map, x, y, floor) : getFloorPoint(x, y, floor);
};

export const addRandomMonsters = ({
  count,
  map,
  charMap,
  isPointInStartRoom,
  getFloorPoint,
  setFloorPointProp,
}) => {
  let successfulMonsters = 0;
  let upperLimit = 0;
  let proposedPoint;
  let proposedX;
  let proposedY;
  let proposedFloorPoint;

  const extraMonsterData = {
    hp: 30,
    speed: 5,
    getAttack() {
      return Math.floor(Math.random() * 7) + 2;
    },
    getArmor() {
      return 1;
    },
    priorities: [],
    name: 'greg',
  };

  const { potentiallyOpenSpaces } = map.floors[map.currentFloor];
  while (successfulMonsters < count && upperLimit < 10000) {
    proposedPoint =
      potentiallyOpenSpaces[
        Math.round(Math.random() * (potentiallyOpenSpaces.length - 1))
      ];
    proposedX = proposedPoint.x;
    proposedY = proposedPoint.y;

    proposedFloorPoint = readFloorPoint({
      getFloorPoint,
      map,
      x: proposedX,
      y: proposedY,
    });
    if (
      !isPointInStartRoom({ x: proposedX, y: proposedY }) &&
      !proposedFloorPoint[floorPointProps.FIXTURE] &&
      !proposedFloorPoint[floorPointProps.OCCUPANT]
    ) {
      console.log(
        `adding a monster to (${proposedX}, ${proposedY})`,
        proposedFloorPoint,
      );
      setFloorPointProp(proposedX, proposedY, {
        ...charMap.monster,
        ...extraMonsterData,
      });
      successfulMonsters++;
    } else {
      console.log(
        `bounced off adding a monster to (${proposedX}, ${proposedY})`,
        proposedFloorPoint,
      );
    }
    upperLimit++;
    if (upperLimit === 10000) {
      console.log('hit upper limit, going to bounce');
    }
  }
};

export const maybeMonsterRetaliate = ({
  monsterLocation,
  forceImmediate = false,
  map,
  getFloorPoint,
  charMap,
  player,
}) => {
  const monsterEntity = readFloorPoint({
    getFloorPoint,
    map,
    x: monsterLocation.x,
    y: monsterLocation.y,
  })?.[floorPointProps.OCCUPANT];
  if (
    !monsterEntity ||
    monsterEntity.char !== charMap.monster.char ||
    monsterEntity.type !== floorPointProps.OCCUPANT
  ) {
    return false;
  }

  const playerEntity = readFloorPoint({
    getFloorPoint,
    map,
    x: player.x,
    y: player.y,
  })?.[floorPointProps.OCCUPANT];
  if (!playerEntity?.hp) {
    return false;
  }

  if (
    !isAdjacentPointToPoint(
      { x: player.x, y: player.y },
      { x: monsterLocation.x, y: monsterLocation.y },
    )
  ) {
    return false;
  }

  const monsterSpeed = getCombatSpeed(monsterEntity, 5);
  const playerSpeed = getCombatSpeed(playerEntity, 10);

  if (typeof monsterEntity.combatBuffer !== 'number') {
    monsterEntity.combatBuffer = 0;
  }
  if (typeof monsterEntity.combatPrimed !== 'boolean') {
    monsterEntity.combatPrimed = false;
  }

  const doMonsterAttack = () => {
    const combatResult = resolveAttack({
      attackerEntity: monsterEntity,
      targetEntity: playerEntity,
    });
    logCombatResult(combatResult);
    return combatResult;
  };

  if (forceImmediate && !monsterEntity.combatPrimed) {
    monsterEntity.combatPrimed = true;
    monsterEntity.combatBuffer = Math.max(
      0,
      monsterEntity.combatBuffer + monsterSpeed - playerSpeed,
    );
    doMonsterAttack();
    return true;
  }

  if (!monsterEntity.combatPrimed) {
    return false;
  }

  monsterEntity.combatBuffer += monsterSpeed;
  let didAttack = false;
  while (monsterEntity.combatBuffer >= playerSpeed && playerEntity.hp > 0) {
    monsterEntity.combatBuffer -= playerSpeed;
    doMonsterAttack();
    didAttack = true;
  }
  return didAttack;
};

export const findAllMonsters = ({ map, getFloorPoint, charMap }) => {
  const monsterSpaces = [];
  const potentiallyOpenSpaces =
    map.floors[map.currentFloor].potentiallyOpenSpaces;
  let currentFloorPoint;

  potentiallyOpenSpaces.forEach((item) => {
    currentFloorPoint = readFloorPoint({
      getFloorPoint,
      map,
      x: item.x,
      y: item.y,
    });
    if (currentFloorPoint.OCCUPANT?.char === charMap.monster.char) {
      monsterSpaces.push(item);
    }
  });

  return monsterSpaces;
};

export const checkAndMoveOccupant = ({
  map,
  x,
  y,
  deltaX,
  deltaY,
  getFloorPoint,
  setFloorPointProp,
  unsetFloorPointProp,
}) => {
  let result = false;
  const currentFloorPoint = readFloorPoint({ getFloorPoint, map, x, y });
  const proposedFloorPoint = readFloorPoint({
    getFloorPoint,
    map,
    x: x + deltaX,
    y: y + deltaY,
  });
  const hasBlockingFixture =
    !!proposedFloorPoint?.FIXTURE &&
    proposedFloorPoint.FIXTURE.blocksMovement !== false;

  if (!proposedFloorPoint?.OCCUPANT && !hasBlockingFixture) {
    setFloorPointProp(x + deltaX, y + deltaY, currentFloorPoint.OCCUPANT);
    unsetFloorPointProp(x, y, floorPointProps.OCCUPANT);
    result = true;
  }

  return result;
};

export const selectMonsterMove = ({ x, y, player, getFloorPoint, map }) => {
  let limit = 0;
  let proposedFloorPoint;
  let deltaX;
  let deltaY;

  if (Math.abs(player.x - x) < 10 && Math.abs(player.y - y) < 10) {
    let movesTowards = [];
    deltaX = Math.sign(player.x - x);
    deltaY = Math.sign(player.y - y);
    if (!deltaX) {
      movesTowards.push({ deltaX: 0, deltaY: deltaY });
      movesTowards.push({ deltaX: x % 2 ? 1 : -1, deltaY: deltaY });
      movesTowards.push({ deltaX: x % 2 ? -1 : 1, deltaY: deltaY });
    } else if (!deltaY) {
      movesTowards.push({ deltaX: deltaX, deltaY: 0 });
      movesTowards.push({ deltaX: deltaX, deltaY: y % 2 ? 1 : -1 });
      movesTowards.push({ deltaX: deltaX, deltaY: y % 2 ? -1 : 1 });
    } else {
      movesTowards.push({ deltaX: deltaX, deltaY: deltaY });
      x % 2
        ? movesTowards.push({ deltaX: deltaX, deltaY: 0 }) &&
          movesTowards.push({ deltaX: 0, deltaY: deltaY })
        : movesTowards.push({ deltaX: 0, deltaY: deltaY }) &&
          movesTowards.push({ deltaX: deltaX, deltaY: 0 });
    }

    proposedFloorPoint = readFloorPoint({
      getFloorPoint,
      map,
      x: x + movesTowards[limit].deltaX,
      y: y + movesTowards[limit].deltaY,
    });
    while (
      limit < 3 &&
      (proposedFloorPoint.OCCUPANT ||
        (proposedFloorPoint.FIXTURE &&
          proposedFloorPoint.FIXTURE.blocksMovement !== false))
    ) {
      proposedFloorPoint = readFloorPoint({
        getFloorPoint,
        map,
        x: x + movesTowards[limit].deltaX,
        y: y + movesTowards[limit].deltaY,
      });
      limit++;
    }
    if (limit < 3) {
      return movesTowards[limit];
    }
    return false;
  }

  deltaX = Math.round(Math.random() * 2 - 1);
  deltaY = Math.round(Math.random() * 2 - 1);
  proposedFloorPoint = readFloorPoint({
    getFloorPoint,
    map,
    x: x + deltaX,
    y: y + deltaY,
  });
  while (
    deltaX === 0 &&
    deltaY === 0 &&
    (proposedFloorPoint.OCCUPANT ||
      (proposedFloorPoint.FIXTURE &&
        proposedFloorPoint.FIXTURE.blocksMovement !== false)) &&
    limit < 10
  ) {
    limit++;
    deltaX = Math.round(Math.random() * 2 - 1);
    deltaY = Math.round(Math.random() * 2 - 1);
    proposedFloorPoint = readFloorPoint({
      getFloorPoint,
      map,
      x: x + deltaX,
      y: y + deltaY,
    });
  }

  if (
    proposedFloorPoint.OCCUPANT ||
    (proposedFloorPoint.FIXTURE &&
      proposedFloorPoint.FIXTURE.blocksMovement !== false)
  ) {
    return false;
  }

  return { deltaX, deltaY };
};

export const runMonsters = ({
  map,
  getFloorPoint,
  charMap,
  player,
  setFloorPointProp,
  unsetFloorPointProp,
}) => {
  const monsterLocations = findAllMonsters({ map, getFloorPoint, charMap });
  monsterLocations.forEach((monsterLocation) => {
    const didRetaliate = maybeMonsterRetaliate({
      monsterLocation,
      map,
      getFloorPoint,
      charMap,
      player,
    });
    if (didRetaliate) {
      return;
    }
    const proposedPoint = selectMonsterMove({
      x: monsterLocation.x,
      y: monsterLocation.y,
      player,
      getFloorPoint,
      map,
    });
    if (proposedPoint) {
      checkAndMoveOccupant({
        map,
        x: monsterLocation.x,
        y: monsterLocation.y,
        deltaX: proposedPoint.deltaX,
        deltaY: proposedPoint.deltaY,
        getFloorPoint,
        setFloorPointProp,
        unsetFloorPointProp,
      });
    }
  });
};
