using System;

namespace Laplace.Game.Multiplayer.Room
{
    public enum RoomVisibility
    {
        Public,
        Private
    }

    public enum DungeonDifficulty
    {
        Normal,
        Hard,
        Nightmare
    }

    [Serializable]
    public class RoomSettings
    {
        public string roomName = "Crimson Crypt Raid";
        public string password = string.Empty;
        public int maxPlayers = 4;
        public RoomVisibility visibility = RoomVisibility.Public;
        public string dungeonId = "crimson_crypt";
        public DungeonDifficulty difficulty = DungeonDifficulty.Normal;
        public int expirationMinutes = 30;
    }

    [Serializable]
    public class RoomInfoSnapshot
    {
        public string roomId;
        public string roomName;
        public string relayJoinCode;
        public string ownerPlayerId;
        public RoomVisibility visibility;
        public string dungeonId;
        public DungeonDifficulty difficulty;
        public int currentPlayers;
        public int maxPlayers;
        public bool hasPassword;
    }
}
