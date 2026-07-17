const pointKey = (x, y) => `${x},${y}`;

const parsePointKey = (key) => {
  const [x, y] = key.split(',').map((value) => Number(value));
  return { x, y };
};

const heuristic = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

const getNeighbors4 = (point) => {
  return [
    { x: point.x + 1, y: point.y },
    { x: point.x - 1, y: point.y },
    { x: point.x, y: point.y + 1 },
    { x: point.x, y: point.y - 1 },
  ];
};

export const aStarPath = ({ start, goal, isWalkable }) => {
  const startKey = pointKey(start.x, start.y);
  const goalKey = pointKey(goal.x, goal.y);

  if (startKey === goalKey) {
    return [start];
  }

  const openSet = new Set([startKey]);
  const cameFrom = new Map();
  const gScore = new Map([[startKey, 0]]);
  const fScore = new Map([[startKey, heuristic(start, goal)]]);

  while (openSet.size > 0) {
    let currentKey = null;
    let currentFScore = Number.POSITIVE_INFINITY;

    for (const candidateKey of openSet) {
      const candidateFScore =
        fScore.get(candidateKey) ?? Number.POSITIVE_INFINITY;
      if (candidateFScore < currentFScore) {
        currentFScore = candidateFScore;
        currentKey = candidateKey;
      }
    }

    if (!currentKey) {
      return null;
    }

    if (currentKey === goalKey) {
      const path = [parsePointKey(currentKey)];
      let walkKey = currentKey;
      while (cameFrom.has(walkKey)) {
        walkKey = cameFrom.get(walkKey);
        path.unshift(parsePointKey(walkKey));
      }
      return path;
    }

    openSet.delete(currentKey);
    const current = parsePointKey(currentKey);

    for (const neighbor of getNeighbors4(current)) {
      if (!isWalkable(neighbor)) {
        continue;
      }

      const neighborKey = pointKey(neighbor.x, neighbor.y);
      const tentativeGScore =
        (gScore.get(currentKey) ?? Number.POSITIVE_INFINITY) + 1;

      if (
        tentativeGScore < (gScore.get(neighborKey) ?? Number.POSITIVE_INFINITY)
      ) {
        cameFrom.set(neighborKey, currentKey);
        gScore.set(neighborKey, tentativeGScore);
        fScore.set(neighborKey, tentativeGScore + heuristic(neighbor, goal));
        openSet.add(neighborKey);
      }
    }
  }

  return null;
};

export const hasPath = ({ start, goal, isWalkable }) => {
  const startKey = pointKey(start.x, start.y);
  const goalKey = pointKey(goal.x, goal.y);

  if (startKey === goalKey) {
    return true;
  }
  if (!isWalkable(start) || !isWalkable(goal)) {
    return false;
  }

  const queue = [start];
  let queueIndex = 0;
  const visited = new Set([startKey]);

  while (queueIndex < queue.length) {
    const current = queue[queueIndex++];

    for (const neighbor of getNeighbors4(current)) {
      if (!isWalkable(neighbor)) {
        continue;
      }

      const neighborKey = pointKey(neighbor.x, neighbor.y);
      if (visited.has(neighborKey)) {
        continue;
      }
      if (neighborKey === goalKey) {
        return true;
      }

      visited.add(neighborKey);
      queue.push(neighbor);
    }
  }

  return false;
};
