import {
  floorPointProps,
  height as defaultHeight,
  width as defaultWidth,
} from './constants.js';
import { alphabet } from './constants.js';
import { deepClone } from './utils.js';
import { formatItemList, getItemDisplayName } from './item-helpers.js';

export const setFloor = (map, val, floor = map.currentFloor) => {
  return (map.floors[floor] = val);
};

export const getDefaultFloorValue = () => {
  return {
    potentiallyOpenSpaces: [],
    grid: [],
    roomCenters: [],
  };
};

export const getFloorGrid = (map, floor = map.currentFloor) => {
  return map.floors[floor].grid;
};

export const getFloorPoint = (map, x, y, floor = map.currentFloor) => {
  const floorGrid = getFloorGrid(map, floor);
  if (!floorGrid[y] || !floorGrid[y][x]) {
    console.warn('floorGrid point missing');
    debugger;
  }
  return floorGrid[y][x];
};

export const getFloorPointTop = (map, x, y, floor = map.currentFloor) => {
  const localFloorPoint = getFloorPoint(map, x, y, floor);

  const floorPointTop =
    localFloorPoint[floorPointProps.OCCUPANT] ||
    localFloorPoint[floorPointProps.FIXTURE] ||
    localFloorPoint[floorPointProps.INVENTORY]?.at(-1) ||
    localFloorPoint[floorPointProps.TERRAIN];

  return floorPointTop;
};

export const getRoomDataTopLayer = (map, floor = map.currentFloor) => {
  const currFloorGrid = getFloorGrid(map, floor);
  return currFloorGrid.map((row, y) => {
    return row.map((column, x) => {
      return getFloorPointTop(map, x, y, floor);
    });
  });
};

export const initializeFloorGrid = (
  map,
  charMap,
  width = defaultWidth,
  height = defaultHeight,
) => {
  for (let y = 0; y < height; y++) {
    getFloorGrid(map)[y] = [];
    for (let x = 0; x < width; x++) {
      getFloorGrid(map)[y][x] = {
        [floorPointProps.TERRAIN]: charMap.void,
        [floorPointProps.INVENTORY]: [],
        [floorPointProps.OCCUPANT]: '',
        [floorPointProps.FIXTURE]: '',
        [floorPointProps.IS_LIT]: false,
        [floorPointProps.LAST_SEEN_HERE]: '',
        [floorPointProps.ATMOSPHERE]: '',
      };
    }
  }
};

export const placeUnlockedDoorsAtPathRoomIntersections = (
  map,
  getFloorPoint,
  setFloorPointProp,
  charMap,
) => {
  const terrainCharAt = (x, y) => {
    return getFloorPoint(map, x, y)?.[floorPointProps.TERRAIN]?.char;
  };

  const isDoorThreshold = (x, y) => {
    const north = terrainCharAt(x, y - 1);
    const south = terrainCharAt(x, y + 1);
    const east = terrainCharAt(x + 1, y);
    const west = terrainCharAt(x - 1, y);

    const northSouthThreshold =
      ((north === charMap.plainFloor.char && south === charMap.path.char) ||
        (north === charMap.path.char && south === charMap.plainFloor.char)) &&
      east !== charMap.path.char &&
      west !== charMap.path.char;

    const eastWestThreshold =
      ((east === charMap.plainFloor.char && west === charMap.path.char) ||
        (east === charMap.path.char && west === charMap.plainFloor.char)) &&
      north !== charMap.path.char &&
      south !== charMap.path.char;

    return northSouthThreshold || eastWestThreshold;
  };

  for (let y = 1; y < defaultHeight - 1; y++) {
    for (let x = 1; x < defaultWidth - 1; x++) {
      const floorPoint = getFloorPoint(map, x, y);
      const terrain = floorPoint?.[floorPointProps.TERRAIN];
      if (terrain?.char !== charMap.path.char) {
        continue;
      }
      if (floorPoint?.[floorPointProps.FIXTURE]) {
        continue;
      }

      if (isDoorThreshold(x, y)) {
        setFloorPointProp(x, y, charMap.closedDoor);
      }
    }
  }
};

export const pushItemToFloorPoint = ({
  map,
  getFloorPoint,
  x,
  y,
  val,
  floor = map.currentFloor,
}) => {
  console.log(
    `pushing item of type ${typeof val} to floor point ( ${x}, ${y}, ${floor})`,
  );
  const instancedItem = deepClone(val);
  console.log({ who: 'pushItemToFloorPoint', instancedItem });
  return getFloorPoint(map, x, y, floor)[floorPointProps.INVENTORY].push(
    instancedItem,
  );
};

export const getItemsFromFloor = ({
  recipient,
  map,
  player,
  getFloorPoint,
  items,
  charMap,
  takeFromFloorPoint,
  setCurrentMenuOptions,
  setCurrentMenuAction,
}) => {
  const itemsHere = getFloorPoint(map, player.x, player.y)
    ?.[floorPointProps.INVENTORY].map((item) => {
      item = items[item] || item;
      const isItem = ![
        charMap.path.char,
        charMap.plainFloor.char,
        charMap.wall.char,
        charMap.void.char,
        charMap.player.char,
      ].includes(item.char);
      return isItem ? item : undefined;
    })
    .filter((item) => !!item);

  console.log({ itemsHere });
  if (itemsHere.length === 1) {
    const item = itemsHere[0];
    recipient.inventory.add(item.key);
    console.log('you pick up', getItemDisplayName(item.key, items));
    takeFromFloorPoint(player.x, player.y, item.key);
  } else if (itemsHere.length > 1) {
    const formattedItemList = formatItemList(itemsHere, items, alphabet);

    console.log(formattedItemList.textList, '\nPlease select an item to take');

    setCurrentMenuOptions(formattedItemList.dataList);
    setCurrentMenuAction((key) => {
      const selectedMenuOption = formattedItemList.dataList[key];
      if (selectedMenuOption) {
        recipient.inventory.add(selectedMenuOption.itemKey);
        console.log(
          'taking ',
          recipient.type,
          'item ',
          `"${key}"`,
          getItemDisplayName(selectedMenuOption.itemKey, items),
          'from floor space',
          '(',
          player.x,
          ',',
          player.y,
          ')',
        );
        takeFromFloorPoint(player.x, player.y, selectedMenuOption.itemKey);
        setCurrentMenuAction(undefined);
        setCurrentMenuOptions(undefined);
      } else if (key === 'Escape') {
        console.log('You decide against touching any of these things.');
        setCurrentMenuAction(undefined);
        setCurrentMenuOptions(undefined);
      } else {
        console.log('Please make a valid selection');
      }
    });
  } else {
    console.log("there's nothing here");
  }
};
