interface RoomUser {
  socketId: string;
  userId: string;
  businessId: string;
  joinedAt: Date;
}

class RoomManager {
  private rooms: Map<string, Set<RoomUser>> = new Map();

  addUserToRoom(room: string, socketId: string, userId: string, businessId: string): void {
    if (!this.rooms.has(room)) {
      this.rooms.set(room, new Set());
    }

    const roomUsers = this.rooms.get(room)!;
    roomUsers.add({
      socketId,
      userId,
      businessId,
      joinedAt: new Date(),
    });
  }

  removeUserFromRoom(room: string, socketId: string): void {
    const roomUsers = this.rooms.get(room);
    if (!roomUsers) return;

    for (const user of roomUsers) {
      if (user.socketId === socketId) {
        roomUsers.delete(user);
        break;
      }
    }

    // Clean up empty rooms
    if (roomUsers.size === 0) {
      this.rooms.delete(room);
    }
  }

  removeUser(socketId: string): void {
    for (const [room, users] of this.rooms.entries()) {
      for (const user of users) {
        if (user.socketId === socketId) {
          users.delete(user);
          break;
        }
      }

      // Clean up empty rooms
      if (users.size === 0) {
        this.rooms.delete(room);
      }
    }
  }

  getRoomUsers(room: string): RoomUser[] {
    const roomUsers = this.rooms.get(room);
    return roomUsers ? Array.from(roomUsers) : [];
  }

  getRoomCount(room: string): number {
    return this.rooms.get(room)?.size || 0;
  }
}

export default new RoomManager();

