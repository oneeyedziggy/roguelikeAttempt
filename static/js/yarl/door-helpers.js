import { floorPointProps, height, roomRadius, width } from './constants.js';
import { aStarPath, hasPath } from './pathfinding.js';
import { generateKeyName } from './item-helpers.js';

const readFloorPoint = ({
  getFloorPoint,
  map,
  x,
  y,
  floor = map?.currentFloor,
}) => {
  return map ? getFloorPoint(map, x, y, floor) : getFloorPoint(x, y, floor);
};

export const playerHasKey = ({ keyId, player, items }) => {
  return Object.keys(player.inventory.items).some((itemKey) => {
    return items[itemKey]?.keyId === keyId;
  });
};

export const tryUnlockDoor = ({
  doorX,
  doorY,
  keyId,
  map,
  getFloorPoint,
  setFloorPointProp,
  charMap,
}) => {
  const door = readFloorPoint({
    getFloorPoint,
    map,
    x: doorX,
    y: doorY,
  })?.[floorPointProps.FIXTURE];
  if (!door?.locked || typeof door.unlock !== 'function') {
    return false;
  }
  const didUnlock = door.unlock(keyId);
  if (didUnlock) {
    setFloorPointProp(doorX, doorY, {
      ...charMap.closedDoor,
      keyId: door.keyId,
      keyName: door.keyName,
    });
  }
  return didUnlock;
};

export const openDoor = ({
  doorX,
  doorY,
  map,
  getFloorPoint,
  setFloorPointProp,
  charMap,
}) => {
  const door = readFloorPoint({
    getFloorPoint,
    map,
    x: doorX,
    y: doorY,
  })?.[floorPointProps.FIXTURE];
  if (door?.name !== 'closedDoor') {
    return false;
  }
  setFloorPointProp(doorX, doorY, {
    ...charMap.openDoor,
    keyId: door.keyId,
    keyName: door.keyName,
  });
  return true;
};

const getOrCreateSplinteredWoodItemKey = ({ items }) => {
  const splinteredWoodItemKey = 'splintered_wood';
  if (!items[splinteredWoodItemKey]) {
    items[splinteredWoodItemKey] = {
      category: 'splinteredWood',
      modifier: 0,
      beattitude: '',
      color: 'rough',
      type: 'splintered wood',
      purpose: 'kindling',
      name: 'splintered wood',
    };
  }
  return splinteredWoodItemKey;
};

const dropSplinteredWood = ({
  x,
  y,
  count,
  items,
  pushItemToFloorPoint,
  charMap,
}) => {
  const splinteredWoodItemKey = getOrCreateSplinteredWoodItemKey({ items });
  for (let i = 0; i < count; i++) {
    pushItemToFloorPoint(x, y, {
      key: splinteredWoodItemKey,
      ...charMap.splinteredWood,
    });
  }
};

export const kickLockedDoor = ({
  doorX,
  doorY,
  attackerEntity = {},
  map,
  getFloorPoint,
  unsetFloorPointProp,
  pushItemToFloorPoint,
  items,
  charMap,
}) => {
  const door = readFloorPoint({
    getFloorPoint,
    map,
    x: doorX,
    y: doorY,
  })?.[floorPointProps.FIXTURE];
  if (!door?.locked) {
    return;
  }

  if (typeof door.hp !== 'number') {
    door.hp = 500;
  }
  if (typeof door.maxHP !== 'number') {
    door.maxHP = 500;
  }
  if (typeof door.encouragementStage !== 'number') {
    door.encouragementStage = 0;
  }

  const attackerAttack =
    typeof attackerEntity.getAttack === 'function'
      ? attackerEntity.getAttack()
      : 1;
  const kickDamage = Math.max(1, attackerAttack);
  const previousHp = door.hp;
  door.hp = Math.max(0, door.hp - kickDamage);

  console.log(
    `[door: debug] ${door.name} hp:${previousHp}->${door.hp}/${door.maxHP} damage:${kickDamage} attackerAttack:${attackerAttack}`,
  );

  console.log('You kick the door. It appears to weaken slightly.');

  const hpRatio = door.hp / door.maxHP;
  if (door.encouragementStage < 1 && hpRatio <= 0.75) {
    door.encouragementStage = 1;
    console.log('A promising crack crawls across the grain. Keep going.');
  }
  if (door.encouragementStage < 2 && hpRatio <= 0.5) {
    door.encouragementStage = 2;
    console.log('The frame shudders. Another few good hits might do it.');
  }
  if (door.encouragementStage < 3 && hpRatio <= 0.25) {
    door.encouragementStage = 3;
    console.log('It is hanging by splinters now. One last push.');
  }

  if (door.hp <= 0 && previousHp > 0) {
    console.log('With a final crash, the door shatters into jagged splinters.');
    unsetFloorPointProp(doorX, doorY, floorPointProps.FIXTURE);
    const splinterCount = Math.floor(Math.random() * 8) + 3;
    dropSplinteredWood({
      x: doorX,
      y: doorY,
      count: splinterCount,
      items,
      pushItemToFloorPoint,
      charMap,
    });
  }
};

const isPassableTerrainPoint = ({
  x,
  y,
  map,
  isInBounds,
  getFloorPoint,
  charMap,
}) => {
  if (!isInBounds(x, y)) {
    return false;
  }
  const floorPoint = readFloorPoint({ getFloorPoint, map, x, y });
  return floorPoint?.[floorPointProps.TERRAIN]?.char !== charMap.void.char;
};

const getDownRoomBounds = ({ getFloorLastRoomCenter }) => {
  const downRoomCenter = getFloorLastRoomCenter();
  return {
    minX: downRoomCenter.x - roomRadius,
    maxX: downRoomCenter.x + roomRadius,
    minY: downRoomCenter.y - roomRadius,
    maxY: downRoomCenter.y + roomRadius,
    center: downRoomCenter,
  };
};

const getDownRoomDoorCandidates = ({
  getFloorLastRoomCenter,
  isInBounds,
  map,
  getFloorPoint,
  charMap,
}) => {
  const { minX, maxX, minY, maxY } = getDownRoomBounds({
    getFloorLastRoomCenter,
  });
  const candidates = [];
  const addCandidate = (doorPoint, insidePoint, outsidePoint) => {
    if (
      !isInBounds(doorPoint.x, doorPoint.y) ||
      !isInBounds(insidePoint.x, insidePoint.y) ||
      !isInBounds(outsidePoint.x, outsidePoint.y)
    ) {
      return;
    }
    const doorFloorPoint = readFloorPoint({
      getFloorPoint,
      map,
      x: doorPoint.x,
      y: doorPoint.y,
    });
    if (
      doorFloorPoint?.[floorPointProps.FIXTURE] ||
      !isPassableTerrainPoint({
        x: doorPoint.x,
        y: doorPoint.y,
        map,
        isInBounds,
        getFloorPoint,
        charMap,
      })
    ) {
      return;
    }
    if (
      !isPassableTerrainPoint({
        x: insidePoint.x,
        y: insidePoint.y,
        map,
        isInBounds,
        getFloorPoint,
        charMap,
      }) ||
      !isPassableTerrainPoint({
        x: outsidePoint.x,
        y: outsidePoint.y,
        map,
        isInBounds,
        getFloorPoint,
        charMap,
      })
    ) {
      return;
    }
    candidates.push({ doorPoint, insidePoint, outsidePoint });
  };

  for (let x = minX + 1; x <= maxX - 1; x++) {
    addCandidate({ x, y: minY }, { x, y: minY + 1 }, { x, y: minY - 1 });
    addCandidate({ x, y: maxY }, { x, y: maxY - 1 }, { x, y: maxY + 1 });
  }
  for (let y = minY + 1; y <= maxY - 1; y++) {
    addCandidate({ x: minX, y }, { x: minX + 1, y }, { x: minX - 1, y });
    addCandidate({ x: maxX, y }, { x: maxX - 1, y }, { x: maxX + 1, y });
  }

  return candidates;
};

const makePathingWalkablePredicate = ({
  blockedDoorPoints = [],
  goalPoint,
  map,
  isInBounds,
  getFloorPoint,
  charMap,
}) => {
  const blockedDoorPointKeys = new Set(
    blockedDoorPoints.map((point) => `${point.x},${point.y}`),
  );
  const goalKey = goalPoint ? `${goalPoint.x},${goalPoint.y}` : null;

  return (point) => {
    if (!isInBounds(point.x, point.y)) {
      return false;
    }
    const key = `${point.x},${point.y}`;
    if (blockedDoorPointKeys.has(key) && key !== goalKey) {
      return false;
    }

    const floorPoint = readFloorPoint({
      getFloorPoint,
      map,
      x: point.x,
      y: point.y,
    });
    if (floorPoint?.[floorPointProps.TERRAIN]?.char === charMap.void.char) {
      return false;
    }
    const fixture = floorPoint?.[floorPointProps.FIXTURE];
    if (fixture?.blocksMovement && key !== goalKey) {
      return false;
    }
    return true;
  };
};

export const placeLockedDoorsAndKeys = ({
  map,
  getFloorRoomCenters,
  getFloorLastRoomCenter,
  getFloorPoint,
  setFloorPointProp,
  pushItemToFloorPoint,
  charMap,
  isInBounds,
  isPointInStartRoom,
  items,
  keyNames,
  allocateDoorKeyId,
}) => {
  const entryPoint = getFloorRoomCenters()[0];
  const downStairsPoint = getFloorLastRoomCenter();
  const candidates = getDownRoomDoorCandidates({
    getFloorLastRoomCenter,
    map,
    isInBounds,
    getFloorPoint,
    charMap,
  });
  if (!candidates.length) {
    return;
  }

  const baseWalkable = makePathingWalkablePredicate({
    blockedDoorPoints: [],
    map,
    isInBounds,
    getFloorPoint,
    charMap,
  });
  const criticalPath =
    aStarPath({
      start: entryPoint,
      goal: downStairsPoint,
      isWalkable: baseWalkable,
    }) || [];

  const criticalPathKeys = new Set(
    criticalPath.map((point) => `${point.x},${point.y}`),
  );
  const manhattanDistance = (a, b) => {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  };
  const distanceToCriticalPath = (point) => {
    if (!criticalPath.length) {
      return Number.POSITIVE_INFINITY;
    }
    let minDist = Number.POSITIVE_INFINITY;
    for (const pathPoint of criticalPath) {
      const dist = manhattanDistance(point, pathPoint);
      if (dist < minDist) {
        minDist = dist;
      }
    }
    return minDist;
  };

  const usedKeyPointKeys = new Set();
  const blockedDoorPoints = [];
  const allCandidateKeyPoints = map.floors[
    map.currentFloor
  ].potentiallyOpenSpaces
    .filter((point) => {
      const floorPoint = readFloorPoint({
        getFloorPoint,
        map,
        x: point.x,
        y: point.y,
      });
      return (
        floorPoint?.[floorPointProps.TERRAIN]?.char !== charMap.void.char &&
        !floorPoint?.[floorPointProps.FIXTURE] &&
        !floorPoint?.[floorPointProps.OCCUPANT] &&
        !isPointInStartRoom(point)
      );
    })
    .sort(() => Math.random() - 0.5);

  candidates.forEach((candidate) => {
    const entrySideWalkable = makePathingWalkablePredicate({
      blockedDoorPoints: [...blockedDoorPoints, candidate.doorPoint],
      goalPoint: candidate.outsidePoint,
      map,
      isInBounds,
      getFloorPoint,
      charMap,
    });

    if (
      !hasPath({
        start: entryPoint,
        goal: candidate.outsidePoint,
        isWalkable: entrySideWalkable,
      })
    ) {
      return;
    }

    const keyId = allocateDoorKeyId();
    if (!keyNames[keyId]) {
      keyNames[keyId] = generateKeyName();
    }
    const keyName = keyNames[keyId];

    const isWalkableToKey = makePathingWalkablePredicate({
      blockedDoorPoints: [...blockedDoorPoints, candidate.doorPoint],
      map,
      isInBounds,
      getFloorPoint,
      charMap,
    });
    const isWalkableToDoorSide = makePathingWalkablePredicate({
      blockedDoorPoints: [...blockedDoorPoints, candidate.doorPoint],
      goalPoint: candidate.outsidePoint,
      map,
      isInBounds,
      getFloorPoint,
      charMap,
    });

    const minDoorDistance = Math.max(3, Math.floor(roomRadius / 2));
    const viableKeyCandidates = allCandidateKeyPoints
      .filter((point) => {
        const pointKey = `${point.x},${point.y}`;
        if (usedKeyPointKeys.has(pointKey)) {
          return false;
        }
        const pointDistToDoorSide = manhattanDistance(
          point,
          candidate.outsidePoint,
        );
        return pointDistToDoorSide >= minDoorDistance;
      })
      .sort((a, b) => {
        return (
          manhattanDistance(a, entryPoint) - manhattanDistance(b, entryPoint)
        );
      })
      .slice(0, 96);

    const branchKeyCandidates = viableKeyCandidates
      .filter((point) => {
        const key = `${point.x},${point.y}`;
        return !criticalPathKeys.has(key) && distanceToCriticalPath(point) <= 3;
      })
      .sort((a, b) => {
        return (
          manhattanDistance(a, entryPoint) - manhattanDistance(b, entryPoint)
        );
      });

    const nearPlayerCandidates = viableKeyCandidates
      .filter((point) => {
        return manhattanDistance(point, entryPoint) <= roomRadius * 3;
      })
      .sort((a, b) => {
        return (
          manhattanDistance(a, entryPoint) - manhattanDistance(b, entryPoint)
        );
      });

    const keyCandidateSearchOrder = [
      ...branchKeyCandidates,
      ...nearPlayerCandidates,
      ...viableKeyCandidates,
    ];

    let chosenKeyPoint = null;
    for (const point of keyCandidateSearchOrder) {
      const pointKey = `${point.x},${point.y}`;
      if (
        !hasPath({
          start: entryPoint,
          goal: point,
          isWalkable: isWalkableToKey,
        })
      ) {
        continue;
      }
      if (
        !hasPath({
          start: point,
          goal: candidate.outsidePoint,
          isWalkable: isWalkableToDoorSide,
        })
      ) {
        continue;
      }
      chosenKeyPoint = point;
      usedKeyPointKeys.add(pointKey);
      break;
    }

    if (!chosenKeyPoint) {
      chosenKeyPoint =
        allCandidateKeyPoints.find((point) => {
          return !usedKeyPointKeys.has(`${point.x},${point.y}`);
        }) || candidate.outsidePoint;
    }

    setFloorPointProp(candidate.doorPoint.x, candidate.doorPoint.y, {
      ...charMap.lockedDoor,
      keyId,
      keyName,
    });
    blockedDoorPoints.push(candidate.doorPoint);

    const itemKey = `key_${keyId}`;
    if (!items[itemKey]) {
      items[itemKey] = {
        category: 'key',
        modifier: 0,
        beattitude: '',
        color: '',
        type: 'key',
        purpose: keyName,
        keyId,
        name: keyName,
      };
    }
    pushItemToFloorPoint(chosenKeyPoint.x, chosenKeyPoint.y, {
      key: itemKey,
      ...charMap.key,
      keyId,
    });
  });
};
