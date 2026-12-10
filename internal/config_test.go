package internal

import (
	"os"
	"path/filepath"
	"testing"
)

func TestConfigManager_LoadDefaultThemeWhenMissing(t *testing.T) {
	tempDir := t.TempDir()
	cm := &ConfigManager{
		Path: filepath.Join(tempDir, "config.json"),
	}

	cfg, err := cm.Load()
	if err != nil {
		t.Fatalf("Load failed: %v", err)
	}
	if cfg.Appearance.Theme != "default" {
		t.Fatalf("expected default theme 'default', got %q", cfg.Appearance.Theme)
	}
}

func TestConfigManager_LoadLegacyConfigDefaultsTheme(t *testing.T) {
	tempDir := t.TempDir()
	cfgPath := filepath.Join(tempDir, "config.json")
	legacyJSON := `{
  "general": { "launchAtLogin": true },
  "shortcuts": { "wakeUp": ["Alt", "Space"], "pasteWaitTime": 150 },
  "appearance": { "opacity": 210, "fontSizeLevel": 3 },
  "window": { "width": 450, "height": 615 }
}`
	if err := os.WriteFile(cfgPath, []byte(legacyJSON), 0644); err != nil {
		t.Fatalf("WriteFile failed: %v", err)
	}

	cm := &ConfigManager{Path: cfgPath}
	cfg, err := cm.Load()
	if err != nil {
		t.Fatalf("Load failed: %v", err)
	}
	if cfg.Appearance.Theme != "default" {
		t.Fatalf("expected legacy config theme to default to 'default', got %q", cfg.Appearance.Theme)
	}
	if cfg.Appearance.Opacity != 210 {
		t.Fatalf("expected opacity 210 to be preserved, got %d", cfg.Appearance.Opacity)
	}
	if cfg.Appearance.FontSizeLevel != 3 {
		t.Fatalf("expected fontSizeLevel 3 to be preserved, got %d", cfg.Appearance.FontSizeLevel)
	}
	if !cfg.General.LaunchAtLogin {
		t.Fatalf("expected launchAtLogin true to be preserved")
	}
}

func TestConfigManager_SaveAndLoadCustomTheme(t *testing.T) {
	tempDir := t.TempDir()
	cm := &ConfigManager{
		Path: filepath.Join(tempDir, "config.json"),
	}

	themes := []string{"dark", "warm", "cyberpunk-neon"}
	for _, wantTheme := range themes {
		cfg, err := cm.Load()
		if err != nil {
			t.Fatalf("Load failed: %v", err)
		}
		cfg.Appearance.Theme = wantTheme
		if err := cm.Save(cfg); err != nil {
			t.Fatalf("Save failed for theme %q: %v", wantTheme, err)
		}

		reloaded, err := cm.Load()
		if err != nil {
			t.Fatalf("Reload failed for theme %q: %v", wantTheme, err)
		}
		if reloaded.Appearance.Theme != wantTheme {
			t.Fatalf("expected reloaded theme %q, got %q", wantTheme, reloaded.Appearance.Theme)
		}
	}
}
