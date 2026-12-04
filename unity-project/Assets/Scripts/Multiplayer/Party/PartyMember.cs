using System;
using Unity.Collections;
using Unity.Netcode;

namespace Laplace.Game.Multiplayer.Party
{
    public struct PartyMember : INetworkSerializable, IEquatable<PartyMember>
    {
        public FixedString32Bytes playerId;
        public FixedString64Bytes nickname;
        public FixedString32Bytes characterId;
        public int level;
        public bool isLeader;
        public bool isReady;

        public void NetworkSerialize<T>(BufferSerializer<T> serializer) where T : IReaderWriter
        {
            serializer.SerializeValue(ref playerId);
            serializer.SerializeValue(ref nickname);
            serializer.SerializeValue(ref characterId);
            serializer.SerializeValue(ref level);
            serializer.SerializeValue(ref isLeader);
            serializer.SerializeValue(ref isReady);
        }

        public bool Equals(PartyMember other) => playerId.Equals(other.playerId);
    }
}
