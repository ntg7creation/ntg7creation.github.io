// A small illustration of the simulator’s movement rules.
// Blue travels along X, red along Z. The service cells sit at -3 and +3.
export const crossing = [
  {
    time: 0, blue: -2, red: -2, label: 'Heading for the same crossing',
    detail: 'Both robots have picked up parcels at the green stations. Blue is heading east and red is heading south. Their routes cross in the middle.',
  },
  {
    time: 1.3, blue: -1, red: -1, label: 'Both robots try to cross',
    detail: 'Both robots try to enter the center tile at the same time. The engine rejects both moves, leaving the crossing empty.',
  },
  {
    time: 4, blue: 0, red: -1, label: 'Red waits, blue crosses',
    detail: 'This time red waits. Blue is the only robot asking to enter the crossing, so it can go ahead.',
  },
  {
    time: 5.9, blue: 2, red: 0, label: 'Red takes its turn',
    detail: 'Blue reaches the orange drop-off station. With the crossing clear, red can continue south.',
  },
  {
    time: 8, blue: 2, red: 2, label: 'Both parcels delivered',
    detail: 'Each robot drops off its parcel from the tile next to the station. The engine checks that the right parcel arrived at the right place.',
  },
]
