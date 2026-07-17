import { deepClone } from './utils.js';
import {
  floorPointProps,
  height,
  roomCount,
  roomRadius,
  width,
} from './constants.js';
import { createHudSystem } from './hud.js';
import {
  createGameTickHandler,
  createMovePlayerHandler,
} from './movement-combat-helpers.js';
import { addRandomItems, getItemDetails } from './item-helpers.js';
import { addRandomMonsters } from './monster-helpers.js';
import { placeLockedDoorsAndKeys } from './door-helpers.js';
import {
  connectRooms,
  setNewRoomCenters,
  setRoomData,
} from './room-generation-helpers.js';
import {
  getDefaultFloorValue,
  getFloorPoint,
  getItemsFromFloor,
  getRoomDataTopLayer,
  initializeFloorGrid,
  placeUnlockedDoorsAtPathRoomIntersections,
  pushItemToFloorPoint,
  setFloor,
} from './room-floor-helpers.js';
import { createPlayer, initPlayerPosition } from './player-helpers.js';
import {
  createCharMap,
  createReverseCharmap,
  getMonsterDetails,
} from './char-map.js';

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
  let nextDoorKeyId = 1;

  ((module = 'rooms') => {
    const moveFloors = (direction) => {
      const transitionPoint = { x: player.x, y: player.y };
      //remove the player from the current floor (so they're not still here when they come back)
      if (
        getFloorPoint(map, player.x, player.y)?.[floorPointProps.OCCUPANT]
          ?.char === charMap.player.char
      ) {
        unsetFloorPointProp(player.x, player.y, floorPointProps.OCCUPANT);
      }
      map.currentFloor += direction;

      if (direction > 0) {
        // down
        if (!getFloor()) {
          initAndDraw({ entryPoint: transitionPoint });
        } else {
          //set player at the same coordinate as the stair used to enter
          initPlayerPosition({
            player,
            toPoint: transitionPoint,
            charMap,
            setFloorPointProp,
          });
          render();
        }
      } else {
        // up
        //set player at the same coordinate as the stair used to enter
        initPlayerPosition({
          player,
          toPoint: transitionPoint,
          charMap,
          setFloorPointProp,
        });
        render();
      }
    };

    // this SHOULD... follow a chain, adding the nearest unconnected item to the chain
    // sometimes cuts through already-connected rooms, making loops or double hallways
    const connectRoomsLocal = () => {
      connectRooms({
        getFloorRoomCenters,
        width,
        height,
        charMap,
        map,
        unsetFloorPointProp,
        setFloorPointProp,
      });
    };

    const initRoomData = (forcedRoomCenter = null) => {
      setFloor(map, getDefaultFloorValue());
      initializeFloorGrid(map, charMap, width, height);
      setNewRoomCentersLocal(roomCount, forcedRoomCenter);
      setRoomDataLocal();
      connectRoomsLocal();
      addDownStairs();
      addUpStairs(forcedRoomCenter);
    };
    eksport(
      {
        initRoomData,
        moveFloors,
      },
      module,
    );
  })();
  let currentMenuAction;
  let currentMenuOptions;

  const textArea = document.getElementById('coolStuff');
  textArea.readOnly = true;
  let gameTick = 0;

  const moveFloors = emport('moveFloors', 'rooms');
  const charMap = createCharMap({ moveFloors });
  const reverseCharmap = createReverseCharmap(charMap);
  const itemDetails = getItemDetails(charMap);
  const monsterDetails = getMonsterDetails(charMap);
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
  const isInBounds = (x, y) => {
    return x >= 0 && x < width && y >= 0 && y < height;
  };
  const isPointInStartRoom = (point) => {
    const startRoomCenter = getFloorRoomCenters()[0];
    if (!startRoomCenter) {
      return false;
    }
    return (
      Math.abs(point.x - startRoomCenter.x) <= roomRadius &&
      Math.abs(point.y - startRoomCenter.y) <= roomRadius
    );
  };

  const setFloorPointProp = (x, y, val, floor = map.currentFloor) => {
    //console.log( `pushing prop ${propName} of type ${typeof val} to floor point ( ${x}, ${y}, ${floor})`);
    //this deepClone causes instances of item to start to be able to differ from that in charMap
    const instancedItem = deepClone(val);
    if (floorPointProps[val.type]) {
      getFloorPoint(map, x, y, floor)[val.type] = instancedItem;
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
      getFloorPoint(map, x, y, floor)[prop] = charMap.void;
    } else if (prop === floorPointProps.INVENTORY) {
      getFloorPoint(map, x, y, floor)[prop] = [];
    } else if (prop === floorPointProps.IS_LIT) {
      getFloorPoint(map, x, y, floor)[prop] = false;
    } else {
      getFloorPoint(map, x, y, floor)[prop] = '';
    }
  };

  // const popItemFromFloorPoint = ( x, y, floor = map.currentFloor ) => {
  //   return getFloorPoint( map, x, y, floor )[floorPointProps.INVENTORY].pop();
  // }

  const takeFromFloorPoint = (x, y, itemKey) => {
    const floorPoint = getFloorPoint(map, x, y);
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

  // const getAllRoomCentersRelationToOtherRoomCenters = ()=>{
  //   return getFloorRoomCenters().map((roomCenter)=>{
  //     return getRoomCenterRelationToOtherRoomCentersAsc(roomCenter.x,roomCenter.y);
  //   });
  // };

  // const average = ( arr ) => {
  //   return arr.reduce( ( item, acc ) => item + acc, 0 ) / arr.length;
  // }

  let stepsRequired;
  const setNewRoomCentersLocal = (count, forcedRoomCenter = null) => {
    stepsRequired = setNewRoomCenters({
      count,
      forcedRoomCenter,
      setFloorRoomCenters,
      getFloorRoomCenters,
      width,
      height,
      roomRadius,
    });
  };

  const hud = createHudSystem({
    width,
    getTick: () => gameTick,
    getPlayerHp: () =>
      getFloorPoint(map, player.x, player.y)?.[floorPointProps.OCCUPANT]?.hp,
    getCurrentFloor: () => map.currentFloor,
  });
  const render = () => {
    let roomString = '';
    //TODO: figure out how to just update a single tile w/o iterating through the whole room
    const currentFloorTopLayer = getRoomDataTopLayer(map);
    for (let y = 0; y < currentFloorTopLayer.length; y++) {
      for (let x = 0; x < currentFloorTopLayer[y].length; x++) {
        roomString +=
          (currentFloorTopLayer[y][x]?.char ||
            items[currentFloorTopLayer[y][x]]?.char) ??
          charMap.void.char;
      }
      roomString += '\n';
    }
    textArea.value = `${roomString}${hud.buildHudText()}`;
  };

  const setRoomDataLocal = () => {
    setRoomData({
      getFloorRoomCenters,
      roomRadius,
      setFloorPointProp,
      charMap,
      map,
    });
  };

  const items = {};

  const keyNames = {};

  // ----------- player movement and such -----------

  const player = createPlayer({
    items,
    charMap,
    pushItemToFloorPoint: (x, y, val, floor = map.currentFloor) => {
      return pushItemToFloorPoint({
        map,
        getFloorPoint,
        x,
        y,
        val,
        floor,
      });
    },
    setCurrentMenuAction: (action) => {
      currentMenuAction = action;
    },
    setCurrentMenuOptions: (options) => {
      currentMenuOptions = options;
    },
  });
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

  const addDownStairs = () => {
    const lastRoomCenter = getFloorLastRoomCenter();
    const x = lastRoomCenter.x;
    const y = lastRoomCenter.y;
    setFloorPointProp(x, y, charMap.stairsDown);
  };

  const addUpStairs = (point = getFloorRoomCenters()[0]) => {
    if (map.currentFloor > 1 && point) {
      setFloorPointProp(point.x, point.y, charMap.stairsUp);
    }
  };

  const doGameTick = createGameTickHandler({
    incrementGameTick: () => {
      gameTick++;
    },
    map,
    getFloorPoint,
    charMap,
    player,
    setFloorPointProp,
    unsetFloorPointProp,
  });

  const initRoomData = emport('initRoomData', 'rooms');
  const initAndDraw = ({ entryPoint } = {}) => {
    initRoomData(entryPoint);
    initPlayerPosition({
      player,
      toPoint: entryPoint || getFloorRoomCenters()[0],
      charMap,
      setFloorPointProp,
    }); //renders room at the end
    placeLockedDoorsAndKeys({
      map,
      getFloorRoomCenters,
      getFloorLastRoomCenter,
      getFloorPoint,
      setFloorPointProp,
      pushItemToFloorPoint: (x, y, val, floor = map.currentFloor) => {
        return pushItemToFloorPoint({
          map,
          getFloorPoint,
          x,
          y,
          val,
          floor,
        });
      },
      charMap,
      isInBounds,
      isPointInStartRoom,
      items,
      keyNames,
      allocateDoorKeyId: () => {
        return nextDoorKeyId++;
      },
    });
    placeUnlockedDoorsAtPathRoomIntersections(
      map,
      getFloorPoint,
      setFloorPointProp,
      charMap,
    );
    addRandomItems({
      count: 10,
      player,
      items,
      charMap,
      pushItemToFloorPoint: (x, y, val, floor = map.currentFloor) => {
        return pushItemToFloorPoint({
          map,
          getFloorPoint,
          x,
          y,
          val,
          floor,
        });
      },
    });
    addRandomMonsters({
      count: 5,
      map,
      charMap,
      isPointInStartRoom,
      getFloorPoint,
      setFloorPointProp,
    });
    render();
  };
  initAndDraw();

  // //attach events
  // const initAndDrawElement = document.getElementById('initAndDraw');
  // initAndDrawElement.addEventListener('click', initAndDraw);
  // //attach events
  // const getMapElement = document.getElementById('getMap');
  // getMapElement.addEventListener('click', () => {
  //   console.log({ map });
  // });

  const movePlayer = createMovePlayerHandler({
    width,
    height,
    map,
    player,
    charMap,
    items,
    getFloorPoint,
    setFloorPointProp,
    unsetFloorPointProp,
    pushItemToFloorPoint: (x, y, val, floor = map.currentFloor) => {
      return pushItemToFloorPoint({
        map,
        getFloorPoint,
        x,
        y,
        val,
        floor,
      });
    },
    render,
    doGameTick,
  });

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
          getItemsFromFloor({
            recipient: player,
            map,
            player,
            getFloorPoint,
            items,
            charMap,
            takeFromFloorPoint,
            setCurrentMenuOptions: (options) => {
              currentMenuOptions = options;
            },
            setCurrentMenuAction: (action) => {
              currentMenuAction = action;
            },
          });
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
