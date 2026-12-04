using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Laplace.Game.Lobby.Controllers
{
    public enum LobbySection
    {
        Home = 0,
        PlayModeSelect = 1,
        Character = 2,
        Inventory = 3,
        Shop = 4,
        Settings = 5,
        Friends = 6,
        Party = 7
    }

    /// <summary>
    /// Handles navigation state, section history stack, and Android hardware Back navigation.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LobbyNavigation : MonoBehaviour
    {
        public event Action<LobbySection, LobbySection> OnSectionChanged;

        public LobbySection CurrentSection { get; private set; } = LobbySection.Home;
        private readonly Stack<LobbySection> _history = new Stack<LobbySection>();

        private void Update()
        {
            if (Keyboard.current != null && Keyboard.current.escapeKey.wasPressedThisFrame)
            {
                NavigateBack();
            }
        }

        public void NavigateTo(LobbySection nextSection, bool immediate = false)
        {
            if (!immediate && CurrentSection == nextSection)
            {
                return;
            }

            LobbySection previous = CurrentSection;
            if (nextSection != LobbySection.Home && previous != nextSection)
            {
                _history.Push(previous);
            }
            else if (nextSection == LobbySection.Home)
            {
                _history.Clear();
            }

            CurrentSection = nextSection;
            OnSectionChanged?.Invoke(previous, nextSection);
        }

        public void NavigateBack()
        {
            if (CurrentSection == LobbySection.Home)
            {
                return;
            }

            LobbySection destination = _history.Count > 0 ? _history.Pop() : LobbySection.Home;
            LobbySection previous = CurrentSection;
            CurrentSection = destination;
            OnSectionChanged?.Invoke(previous, destination);
        }
    }
}
