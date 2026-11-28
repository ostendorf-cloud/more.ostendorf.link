package embedfs_test

import (
	"errors"
	"io/fs"
	"testing"
	"testing/fstest"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/embedfs"
)

func TestSubtree(t *testing.T) {
	t.Parallel()

	fsys := fstest.MapFS{"dist/de/index.html": {Data: []byte("<html>")}}

	sub, err := embedfs.Subtree(fsys, "dist")
	if err != nil {
		t.Fatalf("Subtree() error = %v", err)
	}
	if _, err := fs.Stat(sub, "de/index.html"); err != nil {
		t.Errorf("the subtree lacks de/index.html: %v", err)
	}
}

func TestSubtree_MissingDirectory(t *testing.T) {
	t.Parallel()

	if _, err := embedfs.Subtree(fstest.MapFS{}, "dist"); !errors.Is(err, fs.ErrNotExist) {
		t.Errorf("Subtree() error = %v, want fs.ErrNotExist", err)
	}
}
