import { StateMachineDefinition, ObjectType } from '../types/object'

export const getStateMachine = (type: ObjectType): StateMachineDefinition => {
  switch (type) {
    case 'ticket':
      return {
        initial: 'valid',
        states: {
          valid: {
            on: {
              scan: 'scanned',
              cancel: 'cancelled'
            }
          },
          scanned: {
            on: {
              use: 'used',
              invalidate: 'invalid'
            }
          },
          used: {},
          cancelled: {},
          invalid: {}
        }
      }
    
    case 'inventory_item':
      return {
        initial: 'available',
        states: {
          available: {
            on: {
              reserve: 'reserved',
              sell: 'sold',
              deplete: 'out_of_stock'
            }
          },
          reserved: {
            on: {
              sell: 'sold',
              release: 'available',
              expire: 'available'
            }
          },
          sold: {},
          out_of_stock: {
            on: {
              restock: 'available'
            }
          }
        }
      }
    
    case 'performance_slot':
      return {
        initial: 'scheduled',
        states: {
          scheduled: {
            on: {
              queue: 'in_queue',
              cancel: 'cancelled'
            }
          },
          in_queue: {
            on: {
              start: 'live',
              cancel: 'cancelled'
            }
          },
          live: {
            on: {
              end: 'completed'
            }
          },
          completed: {},
          cancelled: {}
        }
      }
    
    case 'bartender_station':
    case 'vendor_booth':
    case 'ticketing_station':
    case 'payment_terminal':
      return {
        initial: 'active',
        states: {
          active: {
            on: {
              deactivate: 'inactive',
              maintenance: 'maintenance'
            }
          },
          inactive: {
            on: {
              activate: 'active'
            }
          },
          maintenance: {
            on: {
              activate: 'active'
            }
          }
        }
      }
    
    case 'checklist_item':
      return {
        initial: 'pending',
        states: {
          pending: {
            on: {
              complete: 'completed',
              skip: 'skipped'
            }
          },
          completed: {},
          skipped: {}
        }
      }
    
    case 'layout_element':
    case 'qr_code':
    case 'media_file':
    default:
      return {
        initial: 'active',
        states: {
          active: {
            on: {
              deactivate: 'inactive',
              delete: 'deleted'
            }
          },
          inactive: {
            on: {
              activate: 'active'
            }
          },
          deleted: {}
        }
      }
  }
}

export const canTransition = (
  machine: StateMachineDefinition,
  fromState: string,
  event: string
): boolean => {
  const state = machine.states[fromState]
  if (!state || !state.on) return false
  return state.on[event] !== undefined
}

export const getNextState = (
  machine: StateMachineDefinition,
  fromState: string,
  event: string
): string | null => {
  const state = machine.states[fromState]
  if (!state || !state.on) return null
  return state.on[event] || null
}
