import { floorPointProps } from './constants.js';
import { formatCombatDebug, formatCombatHit, resolveAttack } from './combat.js';
import { maybeMonsterRetaliate, runMonsters } from './monster-helpers.js';
import {
  kickLockedDoor,
  openDoor,
  playerHasKey,
  tryUnlockDoor,
} from './door-helpers.js';
import { administerPlayer, updatePlayerPosition } from './player-helpers.js';

export const createGameTickHandler = ({
  incrementGameTick,
  map,
  getFloorPoint,
  charMap,
  player,
  setFloorPointProp,
  unsetFloorPointProp,
}) => {
  return ({ isCombatTick = false } = {}) => {
    incrementGameTick();
    runMonsters({
      map,
      getFloorPoint,
      charMap,
      player,
      setFloorPointProp,
      unsetFloorPointProp,
    });
    if (!isCombatTick) {
      administerPlayer({ player, map, getFloorPoint });
    }
  };
};

export const createMovePlayerHandler = ({
  width,
  height,
  map,
  player,
  charMap,
  items,
  getFloorPoint,
  setFloorPointProp,
  unsetFloorPointProp,
  pushItemToFloorPoint,
  render,
  doGameTick,
}) => {
  return (xOffset, yOffset) => {
    let didCombat = false;
    const newX = player.x + xOffset;
    const newY = player.y + yOffset;
    if (newX < 0 || newX >= width || newY < 0 || newY >= height) {
      return;
    }

    const newSpace = getFloorPoint(map, newX, newY);
    const occupantEntity = newSpace?.OCCUPANT;
    const fixtureEntity = newSpace?.FIXTURE;
    const terrainEntity = newSpace?.TERRAIN;
    const isStairsDown = terrainEntity?.name === 'stairsDown';
    const isStairsUp = terrainEntity?.name === 'stairsUp';
    const isBlockingFixture =
      !!fixtureEntity && fixtureEntity.blocksMovement !== false;

    if (occupantEntity) {
      if (occupantEntity.hp) {
        didCombat = true;
        const attackerEntity =
          getFloorPoint(map, player.x, player.y)?.[floorPointProps.OCCUPANT] ||
          {};
        const combatResult = resolveAttack({
          attackerEntity,
          targetEntity: occupantEntity,
        });

        console.log(formatCombatDebug(combatResult));
        console.log(formatCombatHit(combatResult));

        if (occupantEntity.hp <= 0) {
          unsetFloorPointProp(newX, newY, floorPointProps.OCCUPANT);
        } else {
          maybeMonsterRetaliate({
            monsterLocation: { x: newX, y: newY },
            forceImmediate: true,
            map,
            getFloorPoint,
            charMap,
            player,
          });
        }
      } else {
        occupantEntity.bonk?.();
      }
    } else if (isBlockingFixture) {
      if (fixtureEntity?.locked && fixtureEntity?.keyId) {
        if (playerHasKey({ keyId: fixtureEntity.keyId, player, items })) {
          const didUnlock = tryUnlockDoor({
            doorX: newX,
            doorY: newY,
            keyId: fixtureEntity.keyId,
            map,
            getFloorPoint,
            setFloorPointProp,
            charMap,
          });
          if (didUnlock) {
            const didOpen = openDoor({
              doorX: newX,
              doorY: newY,
              map,
              getFloorPoint,
              setFloorPointProp,
              charMap,
            });
            if (didOpen) {
              updatePlayerPosition({
                player,
                x: newX,
                y: newY,
                map,
                getFloorPoint,
                charMap,
                setFloorPointProp,
                unsetFloorPointProp,
                render,
              });
            }
          }
        } else {
          const attackerEntity =
            getFloorPoint(map, player.x, player.y)?.[
              floorPointProps.OCCUPANT
            ] || {};
          kickLockedDoor({
            doorX: newX,
            doorY: newY,
            attackerEntity,
            map,
            getFloorPoint,
            unsetFloorPointProp,
            pushItemToFloorPoint,
            items,
            charMap,
          });
        }
      } else if (fixtureEntity?.name === 'closedDoor') {
        const didOpen = openDoor({
          doorX: newX,
          doorY: newY,
          map,
          getFloorPoint,
          setFloorPointProp,
          charMap,
        });
        if (didOpen) {
          updatePlayerPosition({
            player,
            x: newX,
            y: newY,
            map,
            getFloorPoint,
            charMap,
            setFloorPointProp,
            unsetFloorPointProp,
            render,
          });
        }
      } else {
        fixtureEntity.bonk?.();
      }
    } else {
      updatePlayerPosition({
        player,
        x: newX,
        y: newY,
        map,
        getFloorPoint,
        charMap,
        setFloorPointProp,
        unsetFloorPointProp,
        render,
      });
      if (isStairsDown) {
        charMap.stairsDown.action();
      } else if (isStairsUp) {
        charMap.stairsUp.action();
      }
    }

    doGameTick({ isCombatTick: didCombat });
    render();
  };
};
