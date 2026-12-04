namespace Laplace.Game.Utilities
{
    /// <summary>
    /// Centralized scene name constants matching EditorBuildSettings.
    /// </summary>
    public static class SceneNames
    {
        public const string Boot = "BootScene";
        public const string Loading = "LoadingScene";
        public const string MainMenu = "MainMenuScene";
        public const string Lobby3D = "Lobby3DScene";
        public const string Dungeon = "DungeonScene";

        public static bool IsValid(string sceneName)
        {
            return sceneName == Boot
                || sceneName == Loading
                || sceneName == MainMenu
                || sceneName == Lobby3D
                || sceneName == Dungeon;
        }
    }
}
