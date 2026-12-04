using System;

namespace Laplace.Game.Multiplayer.Party
{
    [Serializable]
    public class PartyInvitation
    {
        public string inviteId;
        public string partyId;
        public string fromPlayerId;
        public string fromNickname;
        public string targetPlayerId;
    }
}
