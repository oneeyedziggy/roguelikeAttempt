import { floorPointProps } from './constants.js';
import { getFloorPointTop } from './room-floor-helpers.js';

export const connectRoomToClosestAllowed = ({
  originPoint,
  destPoint,
  width,
  height,
  charMap,
  map,
  unsetFloorPointProp,
  setFloorPointProp,
}) => {
  const { x: originX, y: originY } = originPoint;
  if (!destPoint) {
    debugger;
  }
  let {
    roomCenter: { x: destX, y: destY },
  } = destPoint;

  let currX = originX;
  let currY = originY;
  let xSteps = 0;
  let ySteps = 0;

  while (currX !== destX && xSteps < width) {
    if (currY > 0 && currY < height && currX > 0 && currX < width) {
      const currFloorPoint = getFloorPointTop(map, currX, currY);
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
            if (
              getFloorPointTop(map, wallX, wallY)?.char === charMap.void.char
            ) {
              setFloorPointProp(wallX, wallY, charMap.plainFloor);
              setFloorPointProp(wallX, wallY, charMap.wall);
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
      const currFloorPoint = getFloorPointTop(map, currX, currY);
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
            if (
              getFloorPointTop(map, wallX, wallY)?.char === charMap.void.char
            ) {
              setFloorPointProp(wallX, wallY, charMap.plainFloor);
              setFloorPointProp(wallX, wallY, charMap.wall);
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

export const connectRooms = ({
  getFloorRoomCenters,
  width,
  height,
  charMap,
  unsetFloorPointProp,
  setFloorPointProp,
  map,
}) => {
  let connectedPoints = [getFloorRoomCenters()[0]];
  let currentPoint = getFloorRoomCenters()[0];
  let nextPoint;
  for (let i = 0; i < getFloorRoomCenters().length - 1; i++) {
    nextPoint = getNearestPointAllowed({
      originPoint: currentPoint,
      disallowed: connectedPoints,
      getFloorRoomCenters,
    });
    connectRoomToClosestAllowed({
      originPoint: currentPoint,
      destPoint: nextPoint,
      width,
      height,
      charMap,
      unsetFloorPointProp,
      setFloorPointProp,
      map,
    });
    connectedPoints.push(nextPoint.roomCenter);
    currentPoint = nextPoint.roomCenter;
  }
};

export const getRoomCenterRelationToOtherRoomCentersAsc = ({
  x,
  y,
  getFloorRoomCenters,
}) => {
  const result = { point: [x, y], dists: [] };
  getFloorRoomCenters().map((roomCenter) => {
    if (!(x === roomCenter.x && y === roomCenter.y)) {
      const xdiff = roomCenter.x - x;
      const ydiff = roomCenter.y - y;
      const dist = Math.round(Math.sqrt(xdiff ** 2 + ydiff ** 2));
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

export const isPointObjInPointArr = ({ point, pointArr }) => {
  if (point && pointArr) {
    return pointArr.some((arrPoint) => {
      return (
        arrPoint.x === point.roomCenter.x && arrPoint.y === point.roomCenter.y
      );
    });
  }
  return false;
};

export const getNearestPointAllowed = ({
  originPoint,
  disallowed,
  getFloorRoomCenters,
}) => {
  const { x: originX, y: originY } = originPoint;
  const closestPoints = getRoomCenterRelationToOtherRoomCentersAsc({
    x: originX,
    y: originY,
    getFloorRoomCenters,
  }).dists;
  let closestPointIndex = 0;
  let closestPoint = closestPoints[closestPointIndex];
  while (
    isPointObjInPointArr({ point: closestPoint, pointArr: disallowed }) &&
    closestPointIndex <= closestPoints.length
  ) {
    closestPoint = closestPoints[closestPointIndex];
    closestPointIndex++;
  }
  return closestPoint;
};

export const getRandomValidRoomCenter = ({
  getFloorRoomCenters,
  width,
  height,
  roomRadius,
}) => {
  const minSeedPointSpacing = 20;
  const halfMinSpacing = Math.ceil(minSeedPointSpacing / 2);
  const maxSteps = 100;
  const edgeBuffer = 2;
  let proposedX;
  let proposedY;
  let tooClose = true;
  let steps = 0;

  while ((getFloorRoomCenters().length === 0 || tooClose) && steps < maxSteps) {
    proposedX = Math.round(
      Math.random() * (width - minSeedPointSpacing) + halfMinSpacing,
    );
    proposedY = Math.round(
      Math.random() * (height - minSeedPointSpacing) + halfMinSpacing,
    );
    tooClose = getRoomCenterRelationToOtherRoomCentersAsc({
      x: proposedX,
      y: proposedY,
      getFloorRoomCenters,
    }).dists.some((relation) => {
      return relation.dist < minSeedPointSpacing;
    });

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

  return {
    center: {
      x: proposedX,
      y: proposedY,
    },
    steps: steps - 1,
  };
};

export const setNewRoomCenters = ({
  count,
  forcedRoomCenter = null,
  setFloorRoomCenters,
  getFloorRoomCenters,
  width,
  height,
  roomRadius,
}) => {
  setFloorRoomCenters([]);
  const stepsRequired = [];

  if (forcedRoomCenter) {
    getFloorRoomCenters().push(forcedRoomCenter);
    stepsRequired.push(0);
  }

  const remainingCount = forcedRoomCenter ? Math.max(0, count - 1) : count;
  for (let i = 0; i < remainingCount; i++) {
    const { center, steps } = getRandomValidRoomCenter({
      getFloorRoomCenters,
      width,
      height,
      roomRadius,
    });
    getFloorRoomCenters().push(center);
    stepsRequired.push(steps);
  }

  return stepsRequired;
};

export const setRoomData = ({
  getFloorRoomCenters,
  roomRadius,
  setFloorPointProp,
  charMap,
  map,
}) => {
  for (let r = 0; r < getFloorRoomCenters().length; r++) {
    const currentMapCenter = getFloorRoomCenters()[r];
    const yMin = currentMapCenter.y - roomRadius;
    const yMax = currentMapCenter.y + roomRadius;
    for (let y = yMin; y <= yMax; y++) {
      const xMin = currentMapCenter.x - roomRadius;
      const xMax = currentMapCenter.x + roomRadius;
      for (let x = xMin; x <= xMax; x++) {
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
