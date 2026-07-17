//console.clear();
const eksports = {};
const eksport = (eksported, from) => {
  if (!eksports[from]) {
    eksports[from] = {};
  }
  eksports[from] = { ...eksports[from], ...eksported };
};
const emport = (name, from) => {
  return eksports?.[from]?.[name];
};

(() => {
  let map = {
    currentFloor: 1,
    floors: [],
  };

  ((module = 'rooms') => {
    const getFloorPointTop = (x, y, floor = map.currentFloor) => {
      const localFloorPoint = getFloorPoint(x, y, floor);

      const floorPointTop =
        localFloorPoint[floorPointProps.OCCUPANT] ||
        localFloorPoint[floorPointProps.FIXTURE] ||
        localFloorPoint[floorPointProps.INVENTORY]?.at(-1) ||
        localFloorPoint[floorPointProps.TERRAIN];
      return floorPointTop;
    };

    const moveFloors = (direction) => {
      //remove the player from the current floor (so they're not still here when they come back)
      if (
        getFloorPoint(player.x, player.y)?.[floorPointProps.OCCUPANT]?.char ===
        charMap.player.char
      ) {
        unsetFloorPointProp(player.x, player.y, floorPointProps.OCCUPANT);
      }
      map.currentFloor += direction;

      if (direction > 0) {
        // down
        if (!getFloor()) {
          initAndDraw();
        } else {
          //set player at start
          initPlayerPosition(getFloorRoomCenters()[0]);
        }
      } else {
        // up
        //set player at end
        initPlayerPosition(getFloorLastRoomCenter());
      }
    };

    const setFloor = (val, floor = map.currentFloor) => {
      return (map.floors[floor] = val);
    };

    const getDefaultFloorValue = () => {
      return {
        potentiallyOpenSpaces: [],
        grid: [],
        roomCenters: [],
      };
    };

    const getFloorGrid = (floor = map.currentFloor) => {
      return map.floors[floor].grid;
    };

    const getFloorPoint = (x, y, floor = map.currentFloor) => {
      const floorGrid = getFloorGrid(floor);
      if (!floorGrid[y] || !floorGrid[y][x]) {
        console.warn('floorGrid point missing');
        debugger;
      }
      return floorGrid[y][x];
    };

    const getRoomDataTopLayer = () => {
      const currFloorGrid = getFloorGrid();
      return currFloorGrid.map((row, y) => {
        return row.map((column, x) => {
          return getFloorPointTop(x, y);
        });
      });
    };

    const connectRoomToClosestAllowed = (originPoint, destPoint) => {
      const { x: originX, y: originY } = originPoint;
      if (!destPoint) {
        debugger;
      }
      let {
        roomCenter: { x: destX, y: destY },
      } = destPoint;

      let currX = originX, // + (destPoint.xdir * roomRadius),
        currY = originY; // + (destPoint.ydir * roomRadius);
      // destX += (destPoint.xdir * roomRadius) * -1,
      // destY += (destPoint.ydir * roomRadius) * -1;
      //TODO: shuffle the order of these randomly
      let xSteps = 0,
        ySteps = 0;
      while (currX !== destX && xSteps < width) {
        //if the position is in bounds (TODO: figure out why it wouldn't be and remove this)
        if (currY > 0 && currY < height && currX > 0 && currX < width) {
          //and the block is empty or a wall (let paths carve through walls)
          const currFloorPoint = getFloorPointTop(currX, currY);
          if (
            currFloorPoint?.char === charMap.void.char ||
            currFloorPoint?.char === charMap.wall.char
          ) {
            unsetFloorPointProp(currX, currY, floorPointProps.FIXTURE);
            setFloorPointProp(currX, currY, charMap.path);
            map.floors[map.currentFloor].potentiallyOpenSpaces.push({
              x: currX,
              y: currY,
            });
            for (let wallX = currX - 1; wallX <= currX + 1; wallX++) {
              for (let wallY = currY - 1; wallY <= currY + 1; wallY++) {
                const currFloorPoint = getFloorPointTop(wallX, wallY);
                if (
                  getFloorPointTop(wallX, wallY)?.char === charMap.void.char
                ) {
                  setFloorPointProp(wallX, wallY, charMap.plainFloor);
                  setFloorPointProp(wallX, wallY, charMap.wall);
                  const currFloorPointA = getFloorPointTop(wallX, wallY);
                }
              }
            }
          }
          currX += destPoint.xdir;
        }
        xSteps++;
      }
      if (xSteps === width) {
        console.log('x needed too many steps', {
          originPoint,
          destPoint,
          currX,
          currY,
        });
      }
      while (currY !== destY && ySteps < height) {
        if (currY > 0 && currY < height && currX > 0 && currX < width) {
          const currFloorPoint = getFloorPointTop(currX, currY);
          if (
            currFloorPoint?.char === charMap.void.char ||
            currFloorPoint?.char === charMap.wall.char
          ) {
            unsetFloorPointProp(currX, currY, floorPointProps.FIXTURE);
            setFloorPointProp(currX, currY, charMap.path);
            map.floors[map.currentFloor].potentiallyOpenSpaces.push({
              x: currX,
              y: currY,
            });
            for (let wallX = currX - 1; wallX <= currX + 1; wallX++) {
              for (let wallY = currY - 1; wallY <= currY + 1; wallY++) {
                const currFloorPoint = getFloorPointTop(wallX, wallY);
                if (
                  getFloorPointTop(wallX, wallY)?.char === charMap.void.char
                ) {
                  setFloorPointProp(wallX, wallY, charMap.plainFloor);
                  setFloorPointProp(wallX, wallY, charMap.wall);
                  const currFloorPointA = getFloorPointTop(wallX, wallY);
                }
              }
            }
          }
          currY += destPoint.ydir;
        }
        ySteps++;
      }
      if (ySteps === height) {
        console.log('y needed too many steps', {
          originPoint,
          destPoint,
          currX,
          currY,
        });
      }
    };

    // this SHOULD... follow a chain, adding the nearest unconnected item to the chain
    // sometimes cuts through already-connected rooms, making loops or double hallways
    const connectRooms = () => {
      let connectedPoints = [getFloorRoomCenters()[0]];
      let currentPoint = getFloorRoomCenters()[0],
        nextPoint;
      for (let i = 0; i < getFloorRoomCenters().length - 1; i++) {
        nextPoint = getNearestPointAllowed(currentPoint, connectedPoints);
        connectRoomToClosestAllowed(currentPoint, nextPoint);
        connectedPoints.push(nextPoint.roomCenter);
        currentPoint = nextPoint.roomCenter;
      }
    };

    const initRoomData = () => {
      setFloor(getDefaultFloorValue());
      //stub out map.floors[map.currentFloor].grid so that setting getFloorPoint( x, y ) isn't a runtime error
      for (let y = 0; y < height; y++) {
        getFloorGrid()[y] = [];
        for (let x = 0; x < width; x++) {
          getFloorGrid()[y][x] = {
            [floorPointProps.TERRAIN]: charMap.void, //what's the ground made of?
            [floorPointProps.INVENTORY]: [], //mostly pickupable stuff that doesn't block the space
            [floorPointProps.OCCUPANT]: '', //place for player/monster/npc
            [floorPointProps.FIXTURE]: '', //stuff like statue/chest/stairs that take up the space but are not the ground or an occupant
            [floorPointProps.IS_LIT]: false, //light or nah?
            [floorPointProps.LAST_SEEN_HERE]: '', // place to populate w/ items when seens or moved to show when not in line of sight
            [floorPointProps.ATMOSPHERE]: '', //stuff like fog, poison,
          };
        }
      }
      setNewRoomCenters(roomCount);
      setRoomData();
      connectRooms();
      addDownStairs();
      addUpStairs();
    };
    eksport(
      { initRoomData, getFloorPoint, getRoomDataTopLayer, moveFloors },
      module,
    );
  })();
  let currentMenuAction;
  let currentMenuOptions;

  //!!! so long as you're only using primitives, arrays, and objects, no sets/maps/symbols etc..
  //TODO: there's some builtin deepclone doohickey... maybe check that out?
  const deepClone = (obj) => {
    if (typeof obj !== 'object') {
      //implicitly catches arrays where type === "object" but constructor.name === "Array"
      return obj;
    } else {
      let newObj;
      if (obj.constructor.name === 'Array') {
        newObj = [];
      } else {
        newObj = {};
      }
      for (let key in obj) {
        newObj[key] = deepClone(obj[key]);
      }
      return newObj;
    }
  };

  const textArea = document.getElementById('coolStuff');
  textArea.readOnly = true;
  const width = 140,
    height = 50;
  const roomCount = 8;
  const roomRadius = 7;
  let gameTick = 0;

  const floorPointProps = {
    TERRAIN: 'TERRAIN',
    INVENTORY: 'INVENTORY',
    OCCUPANT: 'OCCUPANT',
    FIXTURE: 'FIXTURE',
    IS_LIT: 'IS_LIT',
    LAST_SEEN_HERE: 'LAST_SEEN_HERE',
    ATMOSPHERE: 'ATMOSPHERE',
  };

  const moveFloors = emport('moveFloors', 'rooms');
  //this holds the base categories of things and their map and rendering related properties (TODO: maybe break out actions)
  const charMap = {
    //todo: add/generate index for reverse referencing characters by, like charmap.index[">"].action or whatever
    player: {
      char: '@',
      name: 'player',
      type: floorPointProps.OCCUPANT,
      blocksMovement: true,
      blocksLight: false,
      isCoverable: false,
      bonk: () => {
        console.log('you bonk a into someone familiar');
      },
    },
    plainFloor: {
      char: '.',
      name: 'plainFloor',
      type: floorPointProps.TERRAIN,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: true,
    },
    path: {
      char: 'X',
      name: 'path',
      type: floorPointProps.TERRAIN,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: true,
    },
    stairsDown: {
      char: '>',
      name: 'stairsDown',
      type: floorPointProps.FIXTURE,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: false,
      action: () => moveFloors(1),
    },
    stairsUp: {
      char: '<',
      name: 'stairsUp',
      type: floorPointProps.FIXTURE,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: false,
      action: () => moveFloors(-1),
    },
    wall: {
      char: '█',
      name: 'wall',
      type: floorPointProps.FIXTURE,
      blocksMovement: true,
      blocksLight: true,
      isCoverable: false,
      bonk: () => {
        console.log('you bonk a wall');
      },
    },
    potion: {
      char: '&',
      name: 'potion',
      type: floorPointProps.INVENTORY,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: true,
    },
    weapon: {
      char: '†',
      name: 'weapon',
      type: floorPointProps.INVENTORY,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: true,
    },
    monster: {
      char: 'M',
      name: 'monster',
      type: floorPointProps.OCCUPANT,
      blocksMovement: true,
      blocksLight: false,
      isCoverable: false,
      bonk: () => {
        console.log('You bonk a monster');
      },
    },
    void: {
      char: ' ',
      name: 'void',
      type: floorPointProps.TERRAIN,
      blocksMovement: true,
      blocksLight: false,
      isCoverable: false,
      bonk: () => {
        console.log(
          'You bonk into the nothingness, and the nothingness bonks back into you!',
        );
      },
    },
  };

  const itemDetails = {
    [charMap.weapon.char]: {
      variants: {
        sword: {},
        dagger: {},
      },
    },
    [charMap.potion.char]: {
      variants: {
        red: {},
        blue: {},
      },
    },
  };

  const monsterDetails = {
    [charMap.monster.char]: {
      variants: {},
    },
  };

  const reverseCharmap = {};
  for (let charMapping in charMap) {
    reverseCharmap[charMap[charMapping].char] = charMapping;
  }
  console.log({ charMap, reverseCharmap });

  const getFloorRoomCenters = (floor = map.currentFloor) => {
    return map.floors[floor].roomCenters;
  };
  const getFloorLastRoomCenter = (floor = map.currentFloor) => {
    const roomCenters = getFloorRoomCenters();
    return roomCenters[roomCenters.length - 1];
  };
  const setFloorRoomCenters = (value, floor = map.currentFloor) => {
    return (map.floors[floor].roomCenters = value);
  };

  const getFloor = (floor = map.currentFloor) => {
    return map.floors[floor];
  };

  const getFloorPoint = emport('getFloorPoint', 'rooms');
  const pushItemToFloorPoint = (x, y, val, floor = map.currentFloor) => {
    console.log(
      `pushing item of type ${typeof val} to floor point ( ${x}, ${y}, ${floor})`,
    );
    const instancedItem = deepClone(val);
    //this deepClone causes instances of item to start to be able to differ from that in charMap
    console.log({ who: 'pushItemToFloorPoint', instancedItem });
    return getFloorPoint(x, y, floor)[floorPointProps.INVENTORY].push(
      instancedItem,
    );
  };

  const setFloorPointProp = (x, y, val, floor = map.currentFloor) => {
    //console.log( `pushing prop ${propName} of type ${typeof val} to floor point ( ${x}, ${y}, ${floor})`);
    //this deepClone causes instances of item to start to be able to differ from that in charMap
    const instancedItem = deepClone(val);
    if (floorPointProps[val.type]) {
      getFloorPoint(x, y, floor)[val.type] = instancedItem;
    } else {
      debugger;
      console.warn({
        who: 'setFloorPointProp',
        msg: `Attempting to set item to non existent floorPointProp ${val.type}`,
        instancedItem,
      });
    }
  };

  //todo: is there a better way to do this?
  const unsetFloorPointProp = (x, y, prop, floor = map.currentFloor) => {
    if (prop === floorPointProps.TERRAIN) {
      getFloorPoint(x, y, floor)[prop] = charMap.void;
    } else if (prop === floorPointProps.INVENTORY) {
      getFloorPoint(x, y, floor)[prop] = [];
    } else if (prop === floorPointProps.IS_LIT) {
      getFloorPoint(x, y, floor)[prop] = false;
    } else {
      getFloorPoint(x, y, floor)[prop] = '';
    }
  };

  // const popItemFromFloorPoint = ( x, y, floor = map.currentFloor ) => {
  //   return getFloorPoint( x, y, floor )[floorPointProps.INVENTORY].pop();
  // }

  const takeFromFloorPoint = (x, y, itemKey) => {
    const floorPoint = getFloorPoint(x, y);
    const itemIndex = floorPoint?.[floorPointProps.INVENTORY].findIndex(
      (item) => item.key === itemKey,
    );
    //}
    let result;
    //don't let them steal the floor... until items and such are stored separately or some other check becomes appropriate
    if (itemIndex >= 0) {
      result = floorPoint?.[floorPointProps.INVENTORY]?.splice(itemIndex, 1);
    }
    return result;
  };

  // -------------- more inventory stuff? ---------------

  // const getRandPositionInRandRoom = ( floor = map.currentFloor ) => { //TODO: replace w/ pulling point from floor.potentialSpaces or whatever it's called
  //   const localRoomCenters = getFloorRoomCenters();
  //   const randRoomIndex = Math.round( Math.random() * ( localRoomCenters.length - 1 ) );
  //   const randRoomCenter = localRoomCenters[ randRoomIndex ];

  //   if(!randRoomCenter?.x){
  //     debugger;
  //   }
  //   let randXOffset = Math.round(( Math.random() * ( roomRadius * 2 ) ) - ( roomRadius ) );
  //   let randYOffset = Math.round(( Math.random() * ( roomRadius * 2 ) ) - ( roomRadius ) );

  //   let newX = randRoomCenter.x + randXOffset;
  //   let newY = randRoomCenter.y + randYOffset;

  //   //reRoll if we end up randomly picking stairs
  //   let limiter = 0;
  //   let floorTopPoint = getFloorPointTop( newX, newY );
  //   while ( !floorTopPoint.isCoverable ) {
  //     randXOffset = Math.round(( Math.random() * ( roomRadius * 2 ) ) - ( roomRadius ) );
  //     randYOffset = Math.round(( Math.random() * ( roomRadius * 2 ) ) - ( roomRadius ) );
  //     newX = randRoomCenter.x + randXOffset;
  //     newY = randRoomCenter.y + randYOffset;
  //     floorTopPoint = getFloorPointTop( newX, newY );

  //     limiter++;
  //   }

  //   return {x: newX, y: newY}
  // }

  // -------------- room util stuff -----------------

  //get list of a points distances' to all other points
  const getRoomCenterRelationToOtherRoomCentersAsc = (x, y) => {
    const result = { point: [x, y], dists: [] };
    getFloorRoomCenters().map((roomCenter) => {
      if (!(x === roomCenter.x && y === roomCenter.y)) {
        const xdiff = roomCenter.x - x,
          ydiff = roomCenter.y - y,
          dist = Math.round(Math.sqrt(xdiff ** 2 + ydiff ** 2));
        result.dists.push({
          roomCenter,
          dist,
          xdir: Math.sign(xdiff),
          ydir: Math.sign(ydiff),
        });
      }
    });
    result.dists = result.dists.sort((a, b) => {
      return a.dist - b.dist;
    });
    return result;
  };

  // const getAllRoomCentersRelationToOtherRoomCenters = ()=>{
  //   return getFloorRoomCenters().map((roomCenter)=>{
  //     return getRoomCenterRelationToOtherRoomCentersAsc(roomCenter.x,roomCenter.y);
  //   });
  // };

  // const average = ( arr ) => {
  //   return arr.reduce( ( item, acc ) => item + acc, 0 ) / arr.length;
  // }

  let stepsRequired;
  const getRandomValidRoomCenter = () => {
    const minSeedPointSpacing = 20; //width*height*(0.00043*roomCount)-ish?
    const halfMinSpacing = Math.ceil(minSeedPointSpacing / 2);
    const maxSteps = 100;
    const edgeBuffer = 2;
    let proposedX,
      proposedY,
      tooClose = true,
      steps = 0;

    while (
      (getFloorRoomCenters().length === 0 || tooClose) &&
      steps < maxSteps
    ) {
      ((proposedX = Math.round(
        Math.random() * (width - minSeedPointSpacing) + halfMinSpacing,
      )),
        (proposedY = Math.round(
          Math.random() * (height - minSeedPointSpacing) + halfMinSpacing,
        )),
        (tooClose = getRoomCenterRelationToOtherRoomCentersAsc(
          proposedX,
          proposedY,
        ).dists.some((relation) => {
          return relation.dist < minSeedPointSpacing;
        })));
      const pointIsDuplicate = getFloorRoomCenters().some((roomCenter) => {
        return roomCenter.x === proposedX && roomCenter.y === proposedY;
      });
      if (
        pointIsDuplicate ||
        proposedX < roomRadius + edgeBuffer ||
        proposedX > width - (roomRadius + edgeBuffer) ||
        proposedY < roomRadius + edgeBuffer ||
        proposedY > height - (roomRadius + edgeBuffer)
      ) {
        tooClose = true;
      }
      steps++;
    }
    if (steps >= maxSteps && tooClose) {
      console.error(`getSeedPoint gave up after ${maxSteps} steps`);
    }
    stepsRequired.push(steps - 1);
    return {
      x: proposedX,
      y: proposedY,
    };
  };

  const setNewRoomCenters = (count) => {
    setFloorRoomCenters([]);
    stepsRequired = [];
    for (let i = 0; i < count; i++) {
      getFloorRoomCenters().push(getRandomValidRoomCenter());
    }
  };

  const getRoomDataTopLayer = emport('getRoomDataTopLayer', 'rooms');
  const hudFieldRenderers = {
    tick: () => `Tick: ${gameTick}`,
    playerHp: () => {
      const hp = getFloorPoint(player.x, player.y)?.[floorPointProps.OCCUPANT]
        ?.hp;
      return `Player HP: ${typeof hp === 'number' ? hp : 'n/a'}`;
    },
    floor: () => `Floor: ${map.currentFloor}`,
  };
  // Keep HUD fields in config so settings UI can reorder/toggle them later.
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
      .map((width) => '-'.repeat(width + 2))
      .join('+')}+`;
    const valueRow = `|${cellsWithFiller
      .map((cell, index) => ` ${cell.padEnd(cellWidths[index], ' ')} `)
      .join('|')}|`;

    return `${borderRow}\n${valueRow}\n${borderRow}\n`;
  };
  const render = () => {
    let roomString = '';
    //TODO: figure out how to just update a single tile w/o iterating through the whole room
    const currentFloorTopLayer = getRoomDataTopLayer();
    for (let y = 0; y < currentFloorTopLayer.length; y++) {
      for (let x = 0; x < currentFloorTopLayer[y].length; x++) {
        roomString +=
          (currentFloorTopLayer[y][x]?.char ||
            items[currentFloorTopLayer[y][x]]?.char) ??
          charMap.void.char;
      }
      roomString += '\n';
    }
    textArea.value = `${roomString}${buildHudText()}`;
  };

  const setRoomData = () => {
    //for all roomCenters
    for (let r = 0; r < getFloorRoomCenters().length; r++) {
      //set all tiles within {roomRadius} of the center, to plain floor
      const currentMapCenter = getFloorRoomCenters()[r];
      //assumption that currentMapCenter.y - roomRadius > 0 and currentMapCenter.y + roomRadius < height
      const yMin = currentMapCenter.y - roomRadius,
        yMax = currentMapCenter.y + roomRadius;
      for (let y = yMin; y <= yMax; y++) {
        const xMin = currentMapCenter.x - roomRadius,
          xMax = currentMapCenter.x + roomRadius;
        //assumption that currentMapCenter.x - roomRadius > 0 and currentMapCenter.x + roomRadius < width
        for (let x = xMin; x <= xMax; x++) {
          //for now... the floor of all spaces is plain floor
          setFloorPointProp(x, y, charMap.plainFloor);
          if ([xMin, xMax].includes(x) || [yMin, yMax].includes(y)) {
            setFloorPointProp(x, y, charMap.wall);
          } else {
            map.floors[map.currentFloor].potentiallyOpenSpaces.push({ x, y });
          }
        }
      }
    }
  };

  //todo: make this a generic find obj in array<obj>
  const isPointObjInPointArr = (point, pointArr) => {
    if (point && pointArr) {
      return pointArr.some((arrPoint) => {
        return (
          arrPoint.x === point.roomCenter.x && arrPoint.y === point.roomCenter.y
        );
      });
    } else {
      return false;
    }
  };

  const getNearestPointAllowed = (originPoint, disallowed) => {
    //more rules
    // - if the room overlaps the opposite coord... go half way, then switch coords... then switch back
    // - randomize starting in the x vs y direction
    // -
    const { x: originX, y: originY } = originPoint;

    //n here is Nth closest, and
    const closestPoints = getRoomCenterRelationToOtherRoomCentersAsc(
      originX,
      originY,
    ).dists;
    let closestPointIndex = 0;
    let closestPoint = closestPoints[closestPointIndex];
    while (
      isPointObjInPointArr(closestPoint, disallowed) &&
      closestPointIndex <= closestPoints.length
    ) {
      closestPoint = closestPoints[closestPointIndex];
      closestPointIndex++;
    }
    return closestPoint;
  };

  // ----------- player movement and such -----------

  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const getNextInventoryKeyToUse = () => {
    const inventoryKeys = player.inventory.getLetters();

    let lastLetterIndex = -1;
    for (let i = 0; i < inventoryKeys.length; i++) {
      const indexOfCurrentLetterInAlphabet = alphabet.indexOf(inventoryKeys[i]);
      if (indexOfCurrentLetterInAlphabet > lastLetterIndex) {
        lastLetterIndex = indexOfCurrentLetterInAlphabet;
      }
    }
    //if we have unused space at the end of the alphabet
    if (lastLetterIndex < alphabet.length - 1) {
      // use the next available letter after the last used one
      const nextUnusedLetter = alphabet[lastLetterIndex + 1];
      console.log({ nextUnusedLetter });
      return nextUnusedLetter;
    } else {
      //otherwise, use the first letter of the alphabet NOT used by inventory
      const nextReusedLetter = Array.from(alphabet).find((letter) => {
        return !inventoryKeys.imcludes(letter);
      });
      console.log({ nextReusedLetter });
      return nextReusedLetter;
    }
  };

  const formatItemList = (itemList) => {
    const collapsedCategories = itemList.reduce((acc, item) => {
      const itemData = items[item.key];
      if (!acc[itemData.category]) {
        acc[itemData.category] = [{ quantity: 1, key: item.key }];
      } else {
        const exactItemWasIncremented = acc[itemData.category].some(
          (localItem, index) => {
            let didFind = false;
            if (localItem.key === item.key) {
              acc[itemData.category][index].quantity++;
              didFind = true;
            }
            return didFind;
          },
        );
        if (!exactItemWasIncremented) {
          acc[itemData.category].push({ quantity: 1, key: item.key });
        }
      }
      return acc;
    }, {});

    let dataList = {};
    let letterIndex = 0;
    let textList = '';
    const vowels = ['a', 'e', 'i', 'o', 'u'];
    for (let category in collapsedCategories) {
      const localItems = collapsedCategories[category];
      if (localItems.length === 1) {
        textList += `${category}:\n`;
      } else if (localItems.length > 1) {
        textList += `${category}s:\n`;
      }
      localItems.map((localItem) => {
        const { quantity, key: itemKey } = localItem;
        const itemData = items[itemKey];
        const { modifier, beattitude, color, type, purpose } = itemData;
        //TODO: try printing player inventory w/ this?
        const letter = localItem.letter || alphabet[letterIndex];
        dataList[letter] = {
          quantity: localItem.quantity,
          itemKey: localItem.key,
        };
        //all this a/an and plurality stuff should maybe just be enumerated in the data, but let's see...
        const typeStartswithVowel = vowels.includes(type[0]);
        const quantityIsPlural = quantity > 1;
        const quantityDisplay = quantityIsPlural ? ` ${quantity}` : ' a';
        const modifierDisplay =
          modifier < 0 ? ` ${modifier}` : modifier > 0 ? ` +${modifier}` : '';
        const beattitudeDisplay = beattitude ? ` ${beattitude}` : '';
        const colorDisplay = color ? ` ${color}` : '';
        const typeDisplay = ` ${type}${quantityIsPlural ? 's' : ''}`;
        const purposeDisplay = purpose ? ` of ${purpose}` : '';
        textList += `  ${letter}.)${quantityDisplay}${modifierDisplay}${beattitudeDisplay}${colorDisplay}${typeDisplay}${purposeDisplay}\n`;
        letterIndex++;
      });
    }
    return { textList, dataList };
  };

  const player = {
    x: 0,
    y: 0,
    type: 'player',
    //{ char: charMap.char, }
    //opinion, size, age, shape, colour, origin, material, purpose
    // +3 large ancient triangular red japanese iron stabbing sword
    // +3 1 obsidian mace
    // modifier, beattitude, color, type, purpose
    // -1 blessed iron sword of plenty
    // +2 uncursed purple potion of levitation
    inventory: {
      getLetters: () => {
        let letters = [];
        for (let category in player.inventory.items) {
          const playerItems = player.inventory.items[category];
          for (let i = 0; i < items.length; i++) {
            letters.push(playerItems[i].letter);
          }
        }
        return letters;
      },
      items: {},
      has: (item) => {
        if (player.inventory.items[item.category]) {
          //return index of item in player.inventory
          //strip letter and quantity from items to be able to search through generically
          const { letter, quantity, ...bareItem } = item;
          const stringifiedItem = JSON.stringify(bareItem);
          const stringifiedList = player.inventory.items[item.category].map(
            (innerItem) => {
              //strip letter and quantity from items to be able to search through generically
              const { letter, quantity, ...bareInnerItem } = innerItem;
              return JSON.stringify(bareInnerItem);
            },
          );
          return stringifiedList.indexOf(stringifiedItem);
        } else {
          return false;
        }
      },
      add: (itemKey) => {
        const itemData = items[itemKey];
        //figure out whether you have one of this exact item
        const playerOwnedMatchingItem = player.inventory.items[itemKey];
        //if so, just increase the quantity
        if (playerOwnedMatchingItem) {
          playerOwnedMatchingItem.quantity++;
          //otherwise add a new variant
        } else {
          const nextLetter = getNextInventoryKeyToUse();
          player.inventory.items[itemKey] = {
            letter: nextLetter,
            quantity: 1,
          };
        }
      },
      remove: (itemKey) => {
        if (player.inventory.items[itemKey]?.quantity > 1) {
          player.inventory.items[itemKey].quantity--;
        } else {
          delete player.inventory.items[itemKey];
        }
        // const playerItems = player.inventory.items;
        // if( typeof item === "object" ){
        //   if( playerItems[ item.category ] ){
        //     //find the position if the player has the time
        //     const index = player.inventory.has(item);
        //     let result;
        //     if( index >= 0){
        //       if( playerItems[ item.category ][index].quantity > 1 ){
        //         playerItems[ item.category ][index].quantity--;
        //         result = playerItems[ item.category ][index];
        //       } else {
        //         result = playerItems[ item.category ].splice( index, 1 );
        //       }
        //     }
        //     if(playerItems[ item.category ].length === 0){
        //       delete playerItems[ item.category ];
        //     }
        //     return result;
        //   } else {
        //     console.log("you don't have any of these to remove");
        //     return false;
        //   }
        // } else if ( typeof item === "string" ){
        //   for( let category in player.inventory.items ){
        //     const items = playerItems[ category ];
        //     const foundItem = items.find( (innerItem) => innerItem.letter === item );
        //     if(foundItem){
        //       //TODO: recursive?
        //       return player.inventory.remove(foundItem);
        //     }
        //   }
        // }
        // return false;
      },
      open: () => {
        const inventoryArray = [];
        Object.entries(player.inventory.items).forEach((item) => {
          for (let i = 0; i < item[1].quantity; i++) {
            inventoryArray.push({ key: item[0] });
          }
        });
        const formattedItemList = formatItemList(inventoryArray);
        console.log(formattedItemList.textList);

        currentMenuOptions = formattedItemList.dataList;
        currentMenuAction = (key) => {
          const selectedMenuOption = currentMenuOptions[key];
          if (selectedMenuOption) {
            //todo: get from list of valid actions from item types?
            const newMenuOptions = {
              d: 'drop',
              u: 'use',
              e: 'equip',
              i: 'inspect', //print item flavor text?
              t: 'throw', //induce direction choice, then raytrace there, do some impact action on (or right before?) impacted tile
            };
            let prompt = '';
            for (option in newMenuOptions) {
              prompt += `${option}.) ${newMenuOptions[option]}\n`;
            }
            console.log(prompt);

            currentMenuAction = (key) => {
              switch (key) {
                case 'd':
                  player.inventory.remove(selectedMenuOption.itemKey);
                  console.log(
                    `Dropping ${selectedMenuOption.itemKey} to floor point ( ${player.x}, ${player.y})`,
                  );

                  pushItemToFloorPoint(player.x, player.y, {
                    key: selectedMenuOption.itemKey,
                    ...charMap[items[selectedMenuOption.itemKey].category],
                  });
                  currentMenuAction = undefined;
                  currentMenuOptions = undefined;
                  break;
                case 'e':
                  break;
                case 'i':
                  break;
                case 't':
                  break;
                case 'Escape':
                  console.log(
                    'You decide against doing anything with this item.',
                  );
                  currentMenuAction = undefined;
                  currentMenuOptions = undefined;
                  break;
                default:
                  console.log('Please make a valid selection');
                  break;
              }
            };
          } else if (key === 'Escape') {
            console.log('You decide against doing anything with these items.');
            currentMenuAction = undefined;
            currentMenuOptions = undefined;
          } else {
            console.log('Please make a valid selection');
          }
        };
      },
    },
  };
  //unit test material
  //add one
  // player.inventory.give( { category: "weapon", modifier: 3, beattitude: "uncursed", color: "red", type: "knife", purpose: "stabbing" } );
  // //add 2
  // player.inventory.give( { category: "potion", modifier: -1, beattitude: "cursed", color: "clear", type: "potion", purpose: "hydrating" } );
  // //add 3, a second item w/ a recurring type
  // player.inventory.give( { category: "potion", modifier: 2, beattitude: "blessed", color: "orange", type: "potion", purpose: "juice" } );
  // //remove 2 to test take
  // player.inventory.take( { category: "potion", modifier: -1, beattitude: "cursed", color: "clear", type: "potion", purpose: "hydrating" } );
  // //add 4 to test next-letter acquisition
  // player.inventory.give( { category: "weapon", modifier: -2, beattitude: "cursed", color: "blue", type: "flail", purpose: "balls" } );
  // //add 5 - an exact duplicate of 3 to test quantity display
  // player.inventory.give( { category: "potion", modifier: 2, beattitude: "blessed", color: "orange", type: "potion", purpose: "juice" } );
  // // add 2 more of #1 then remove one of them to test quantity decrementing
  // player.inventory.give( { category: "weapon", modifier: 3, beattitude: "uncursed", color: "red", type: "knife", purpose: "stabbing" } );
  // player.inventory.give( { category: "weapon", modifier: 3, beattitude: "uncursed", color: "red", type: "knife", purpose: "stabbing" } );
  // player.inventory.take( { category: "weapon", modifier: 3, beattitude: "uncursed", color: "red", type: "knife", purpose: "stabbing" } );
  // player.inventory.take( { category: "weapon", modifier: 3, beattitude: "uncursed", color: "red", type: "knife", purpose: "stabbing" } );
  // //take one of item 3 / c to test take by letter
  // player.inventory.take( "c" );
  // console.log( { inv: player.inventory.items } );
  // console.log( player.inventory.list() );

  //TODO:
  /*
    x generate loot
      - level appropriate?    
    x store item in map tile
    - pick up loot
    - select which loot given multiple items on one map tile
    - execute actions for a given item by letter
  */

  const updatePlayerPosition = (x, y) => {
    //NOTE: just a safety... might need to change if player.char changes from, like invisibility or polymorph or whatever
    const currentFloorPoint = getFloorPoint(player.x, player.y);
    if (
      currentFloorPoint[floorPointProps.OCCUPANT]?.name === charMap.player.name
    ) {
      setFloorPointProp(x, y, currentFloorPoint.OCCUPANT);
      unsetFloorPointProp(player.x, player.y, floorPointProps.OCCUPANT);
      player.x = x;
      player.y = y;
    } else {
      console.warn("Tyler's not here, Tyler went away, Tyler's gone!");
    }
    render();
  };

  const initPlayerPosition = (toPoint) => {
    player.x = toPoint.x; //+1's temp to keep from overwriting stairs
    player.y = toPoint.y;
    const detailedPlayerData = {
      ...charMap.player,
      hp: 100,
      maxHP: 100,
      getArmor() {
        return 1;
      },
      xp: 0,
      getAttack() {
        return 10;
      }, //TODO: derive this on the fly... more like a "getAttack"
    };
    setFloorPointProp(player.x, player.y, detailedPlayerData);
  };

  const addDownStairs = () => {
    const lastRoomCenter = getFloorLastRoomCenter();
    const x = lastRoomCenter.x;
    const y = lastRoomCenter.y;
    setFloorPointProp(x, y, charMap.stairsDown);
  };

  const addUpStairs = () => {
    if (map.currentFloor > 1) {
      const x = getFloorRoomCenters()[0].x;
      const y = getFloorRoomCenters()[0].y;
      setFloorPointProp(x, y, charMap.stairsUp);
    }
  };

  const hashItem = (item) => {
    return `${item.category}_${item.modifier}_${item.beattitude}_${item.color}_${item.purpose}_${item.type}`;
  };
  const items = {};

  const addRandomMonsters = (count) => {
    let successfulMonsters = 0,
      upperLimit = 0;
    let proposedPoint, proposedX, proposedY, proposedFloorPoint;
    const extraMonsterShit = {
      hp: 30,
      getAttack() {
        return 5;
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

      proposedFloorPoint = getFloorPoint(proposedX, proposedY);
      if (
        !proposedFloorPoint[floorPointProps.FIXTURE] &&
        !proposedFloorPoint[floorPointProps.OCCUPANT]
      ) {
        console.log(
          `adding a monster to (${proposedX}, ${proposedY})`,
          proposedFloorPoint,
        );
        setFloorPointProp(proposedX, proposedY, {
          ...charMap.monster,
          ...extraMonsterShit,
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

  const addRandomItems = (count) => {
    //count = 2;
    let randomPosition;
    const randomItems = [
      {
        category: 'weapon',
        modifier: 3,
        beattitude: 'uncursed',
        color: 'red',
        type: 'knife',
        purpose: 'stabbing',
      },
      {
        category: 'weapon',
        modifier: -2,
        beattitude: 'cursed',
        color: 'blue',
        type: 'flail',
        purpose: 'balls',
      },
      {
        category: 'weapon',
        modifier: -2,
        beattitude: 'cursed',
        color: 'blue',
        type: 'flail',
        purpose: 'balls',
      },
      {
        category: 'potion',
        modifier: -1,
        beattitude: 'cursed',
        color: 'clear',
        type: 'potion',
        purpose: 'hydrating',
      },
      {
        category: 'potion',
        modifier: -1,
        beattitude: 'cursed',
        color: 'clear',
        type: 'potion',
        purpose: 'hydrating',
      },
      {
        category: 'potion',
        modifier: -1,
        beattitude: 'cursed',
        color: 'clear',
        type: 'potion',
        purpose: 'hydrating',
      },
      {
        category: 'potion',
        modifier: 2,
        beattitude: 'blessed',
        color: 'orange',
        type: 'potion',
        purpose: 'juice',
      },
      {
        category: 'potion',
        modifier: 2,
        beattitude: 'blessed',
        color: 'orange',
        type: 'potion',
        purpose: 'juice',
      },
      {
        category: 'potion',
        modifier: 2,
        beattitude: 'blessed',
        color: 'orange',
        type: 'potion',
        purpose: 'juice',
      },
      {
        category: 'potion',
        modifier: 2,
        beattitude: 'blessed',
        color: 'orange',
        type: 'potion',
        purpose: 'juice',
      },
      // { category: "monster", modifier: 0, beattitude: "", color: "mischevous", type: "kobold", purpose: "" }
    ];
    let randNum;
    let randItem;
    for (let i = 0; i < count; i++) {
      randomPosition = { x: player.x + 1, y: player.y + 1 }; //getRandPositionInRandRoom();
      randNum = i % randomItems.length;
      randItem = randomItems[randNum];
      //TODO: sort specific items and categories
      const itemKey = hashItem(randItem);
      const pushedItem = { key: itemKey, ...charMap[randItem.category] };
      if (!items[itemKey]) {
        items[itemKey] = randItem;
      }
      pushItemToFloorPoint(randomPosition.x, randomPosition.y, pushedItem);
    }
  };

  const findAllMonsters = () => {
    const monsterSpaces = [];
    const potentiallyOpenSpaces =
      map.floors[map.currentFloor].potentiallyOpenSpaces;
    let item, currentFloorPoint;
    // for(let i = 0; i < potentiallyOpenSpaces.length; i++){
    //   item = potentiallyOpenSpaces[i];
    potentiallyOpenSpaces.forEach((item) => {
      currentFloorPoint = getFloorPoint(item.x, item.y);
      if (currentFloorPoint.OCCUPANT?.char === charMap.monster.char) {
        monsterSpaces.push(item);
      }
    });
    //}
    return monsterSpaces;
  };

  const checkAndMoveOccupant = (x, y, deltaX, deltaY) => {
    let result = false;
    const currentFloorPoint = getFloorPoint(x, y);
    const proposedFloorPoint = getFloorPoint(x + deltaX, y + deltaY);
    if (!proposedFloorPoint?.OCCUPANT && !proposedFloorPoint?.FIXTURE) {
      setFloorPointProp(x + deltaX, y + deltaY, currentFloorPoint.OCCUPANT);
      unsetFloorPointProp(x, y, floorPointProps.OCCUPANT);
      result = true;
    }
    return result;
  };

  //random
  const selectMonsterMove = (x, y) => {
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
        movesTowards.push({ deltaX: x % 2 ? 1 : -1, deltaY: deltaY }); // x % 2 to make the order of these "random"
        movesTowards.push({ deltaX: x % 2 ? -1 : 1, deltaY: deltaY });
      } else if (!deltaY) {
        movesTowards.push({ deltaX: deltaX, deltaY: 0 });
        movesTowards.push({ deltaX: deltaX, deltaY: y % 2 ? 1 : -1 }); // y % 2 to make the order of these "random"
        movesTowards.push({ deltaX: deltaX, deltaY: y % 2 ? -1 : 1 });
      } else {
        movesTowards.push({ deltaX: deltaX, deltaY: deltaY });
        // to make the order of these "random"
        x % 2
          ? movesTowards.push({ deltaX: deltaX, deltaY: 0 }) &&
            movesTowards.push({ deltaX: 0, deltaY: deltaY })
          : movesTowards.push({ deltaX: 0, deltaY: deltaY }) &&
            movesTowards.push({ deltaX: deltaX, deltaY: 0 });
      }

      proposedFloorPoint = getFloorPoint(
        x + movesTowards[limit].deltaX,
        y + movesTowards[limit].deltaY,
      );
      while (
        limit < 3 &&
        (proposedFloorPoint.OCCUPANT || proposedFloorPoint.FIXTURE)
      ) {
        proposedFloorPoint = getFloorPoint(
          x + movesTowards[limit].deltaX,
          y + movesTowards[limit].deltaY,
        );
        limit++;
      }
      if (limit < 3) {
        return movesTowards[limit];
      } else {
        return false;
      }
    } else {
      deltaX = Math.round(Math.random() * 2 - 1);
      deltaY = Math.round(Math.random() * 2 - 1);
      proposedFloorPoint = getFloorPoint(x + deltaX, y + deltaY);
      while (
        deltaX === 0 &&
        deltaY === 0 &&
        (proposedFloorPoint.OCCUPANT || proposedFloorPoint.FIXTURE) &&
        limit < 10
      ) {
        limit++;
        deltaX = Math.round(Math.random() * 2 - 1);
        deltaY = Math.round(Math.random() * 2 - 1);
        proposedFloorPoint = getFloorPoint(x + deltaX, y + deltaY);
      }
      if (proposedFloorPoint.OCCUPANT || proposedFloorPoint.FIXTURE) {
        return false;
      } else {
        return { deltaX, deltaY };
      }
    }
  };
  const runMonsters = () => {
    const monsterLocations = findAllMonsters();
    monsterLocations.forEach((monsterLocation) => {
      const proposedPoint = selectMonsterMove(
        monsterLocation.x,
        monsterLocation.y,
      );
      if (proposedPoint) {
        checkAndMoveOccupant(
          monsterLocation.x,
          monsterLocation.y,
          proposedPoint.deltaX,
          proposedPoint.deltaY,
        );
      }
    });
  };

  const administerPlayer = () => {
    const playerEntity = getFloorPoint(player.x, player.y).OCCUPANT;
    const maxHp =
      typeof playerEntity.maxHP === 'number' ? playerEntity.maxHP : 100;
    playerEntity.hp = Math.min(maxHp, playerEntity.hp + 1);
    //getFloorPoint(player.x, player.y).OCCUPANT.satiation -= 1;
  };

  const doGameTick = ({ isCombatTick = false } = {}) => {
    gameTick++;
    runMonsters();
    if (!isCombatTick) {
      administerPlayer();
    }
  };

  const initRoomData = emport('initRoomData', 'rooms');
  const initAndDraw = () => {
    initRoomData();
    initPlayerPosition(getFloorRoomCenters()[0]); //renders room at the end
    addRandomItems(10);
    addRandomMonsters(5);
    render();
  };
  initAndDraw();

  //attach events
  const initAndDrawElement = document.getElementById('initAndDraw');
  initAndDrawElement.addEventListener('click', initAndDraw);
  //attach events
  const getMapElement = document.getElementById('getMap');
  getMapElement.addEventListener('click', () => {
    console.log({ map });
  });

  function stuff(a) {
    console.log(a);
  }
  function thing() {
    stuff('boop');
  }

  const movePlayer = (xOffset, yOffset) => {
    let didCombat = false;
    const newX = player.x + xOffset,
      newY = player.y + yOffset;
    if (newX < 0 || newX >= width || newY < 0 || newY >= height) {
      return;
    }

    const newSpace = getFloorPoint(newX, newY);
    const blockingEntity = newSpace?.OCCUPANT || newSpace?.FIXTURE;

    if (!blockingEntity) {
      if (newSpace?.FIXTURE?.name === 'stairsDown') {
        charMap.stairsDown.action();
      } else if (newSpace?.FIXTURE?.name === 'stairsUp') {
        charMap.stairsUp.action();
      } else {
        updatePlayerPosition(newX, newY);
      }
    } else {
      if (blockingEntity.hp) {
        didCombat = true;
        const attackerEntity =
          getFloorPoint(player.x, player.y)?.[floorPointProps.OCCUPANT] || {};
        const playerAttack =
          typeof attackerEntity.getAttack === 'function'
            ? attackerEntity.getAttack()
            : 0;
        const targetArmor =
          typeof blockingEntity.getArmor === 'function'
            ? blockingEntity.getArmor()
            : 0;
        const attackerName = attackerEntity.name || 'player';
        const targetName = blockingEntity.name || 'monster';
        const playerHpBefore =
          typeof attackerEntity.hp === 'number' ? attackerEntity.hp : undefined;
        const playerArmor =
          typeof attackerEntity.getArmor === 'function'
            ? attackerEntity.getArmor()
            : 0;
        const targetHpBefore = blockingEntity.hp;
        const targetAttack =
          typeof blockingEntity.getAttack === 'function'
            ? blockingEntity.getAttack()
            : 0;
        const damage = Math.max(0, playerAttack - targetArmor);
        blockingEntity.hp -= damage;

        console.log(
          `[combat: debug] ${attackerName} hp:${playerHpBefore ?? 'n/a'} defence:${playerArmor} attack:${playerAttack} | ${targetName} hp:${targetHpBefore}->${blockingEntity.hp} defence:${targetArmor} attack:${targetAttack}`,
        );
        console.log(`${attackerName} hits ${targetName} for ${damage} damage`);

        if (blockingEntity.hp <= 0) {
          unsetFloorPointProp(newX, newY, floorPointProps.OCCUPANT);
        }
      } else {
        blockingEntity.bonk?.();
      }
    }
    doGameTick({ isCombatTick: didCombat });
    render();
  };

  const getItemsFromFloor = (recipient) => {
    const itemsHere = getFloorPoint(player.x, player.y)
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
      //TODO: test
      let item = itemsHere[0];
      recipient.inventory.add(item.key);
      console.log(
        'taking',
        item.key,
        'from',
        '(',
        player.x,
        ',',
        player.y,
        ')',
      );
      takeFromFloorPoint(player.x, player.y, item.key);
    } else if (itemsHere.length > 1) {
      let formattedItemList = formatItemList(itemsHere);

      //todo: replace console.log w/ an abstract output to eventHistory... thing...
      //    and/or code for it to cut into the map display
      console.log(
        formattedItemList.textList,
        '\nPlease select an item to take',
      );

      currentMenuOptions = formattedItemList.dataList;
      currentMenuAction = (key) => {
        let selectedMenuOption = currentMenuOptions[key];
        if (selectedMenuOption) {
          recipient.inventory.add(selectedMenuOption.itemKey);
          console.log(
            'taking ',
            recipient.type,
            'item ',
            `"${key}"`,
            selectedMenuOption.itemKey,
            'from floor space',
            '(',
            player.x,
            ',',
            player.y,
            ')',
          );
          takeFromFloorPoint(player.x, player.y, selectedMenuOption.itemKey); //TODO make this function work w/ an object
          currentMenuAction = undefined;
          currentMenuOptions = undefined;
        } else if (key === 'Escape') {
          console.log('You decide against touching any of these things.');
          currentMenuAction = undefined;
          currentMenuOptions = undefined;
        } else {
          console.log('Please make a valid selection');
        }
      };
    } else {
      //TODO: something when there's no items...
      console.log("there's nothing here");
    }
  };

  const keydownHandler = (event) => {
    const { key } = event;
    const keysThatControlGame = [
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Home',
      'End',
      'PageUp',
      'PageDown',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      'g',
      'i',
      'Escape',
    ];
    if (keysThatControlGame.includes(key)) {
      event.preventDefault();
    }

    if (currentMenuAction && Object.keys(currentMenuOptions).length) {
      currentMenuAction(key);
    } else {
      switch (key) {
        case 'ArrowUp':
        case '8':
          movePlayer(0, -1);
          break;
        case 'ArrowDown':
        case '2':
          movePlayer(0, 1);
          break;
        case 'ArrowLeft':
        case '4':
          movePlayer(-1, 0);
          break;
        case 'ArrowRight':
        case '6':
          movePlayer(1, 0);
          break;
        case 'Home':
        case '7':
          movePlayer(-1, -1);
          break;
        case 'PageUp':
        case '9':
          movePlayer(1, -1);
          break;
        case 'PageDown':
        case '3':
          movePlayer(1, 1);
          break;
        case 'End':
        case '1':
          movePlayer(-1, 1);
          break;
        case '5':
          //todo: game tick?
          break;
        // case ".": //these are currently automatic
        // case ">":
        //   movePlayer( 0, 0 );
        //   console.log( "wait" );
        //   break;
        // case ",": //these are currently automatic
        // case "<":
        //   movePlayer( 0, 0 );
        //   console.log( "wait" );
        //   break;
        case 'g':
          getItemsFromFloor(player);
          break;
        case 'i':
          player.inventory.open();
          break;
      }
    }
  };
  window.addEventListener('keydown', keydownHandler);
})();

/*
some todo:
provide options for player inventory
x  - drop? 
  - equip?
make inventory interactable
x  - drop, 
  - throw, equip... etc
optimize seed point picker and dump more data when it exceeds 100 steps
x update to distinguish between walls and void/air/rock between rooms.
parameterize room generator to allow ensuring floor below a hole above
  - what to do if they fall through from above after generating the lower floor?
  - generate new spaces? how to prevent getting trapped in a pit?
make some more room types, connection patterns
 - round, special, big, hollow, other shapes
 - connect in star, fully connected, extra connected
 - generate some unconnected
 - move room count/radius to floor data
 - add room options and connection type to floor data
make fog of war system
 - ohhh gods lighting was a whole mess... ray tracing is a whole thing... 
    even perfect lines from the center to each point on a circle at a certain radius leave gaps in the cast light... 
    probably need to simulate higher resolution...
make some interactable items...
plan discovery systems... potion/scroll
make item generation t2
make some utilities spawn hazards
make some monsters / "ai"?

convert map over arrays?

k, so... 0 always base terrain or hole? check 0 and 1?
  - always check lowest X layers when adding an item to a space to see if it falls down?
  - 

  
toDone:
x "finish" room gen
x make controllable player
x make map hold data / more than one item per space, etc
x make shit actually care about something besides the first index of each space
x  -make player not erase up stairs after stepping off them or being spawned onto them
x  -push and read last index on checks
x  -save map.level[x].roomCenters w/ each floor
x  -make the data for each tile more like { items: [], groundEntities:x, terrain: [], floorCoverings: [], hoveringEntities: []}
x  -distinguish items / terrain / player / etc...
x use actions from charmap
x make item generation t0
x make inventory 
x make some utilities to move player 
x print player inventory

*/
