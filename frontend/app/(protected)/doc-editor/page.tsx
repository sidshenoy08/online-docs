'use client';

import dynamic from 'next/dynamic';
import { useRef, useState, useEffect } from 'react';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import CheckIcon from '@mui/icons-material/Check';
import { pdfExporter } from 'quill-to-pdf';
import { saveAs } from 'file-saver';
import { useSearchParams } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Modal from '@mui/material/Modal';
import GroupsIcon from '@mui/icons-material/Groups';
import Autocomplete from '@mui/material/Autocomplete';


import Navbar from '@/components/Navbar';
import { useAuthStore } from '@/app/store/authStore';

type User = {
  id: number;
  email: string;
};

const Editor = dynamic(() => import('@/components/editor/Editor'), {
  ssr: false
});

// Define the RichTextEditorHandle type
type EditorHandle = {
  getContents: () => object;
  setContents: (content: object) => void;
};

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 400,
  bgcolor: 'background.paper',
  border: '2px solid #000',
  boxShadow: 24,
  p: 4,
};

export default function DocEditor() {
  const editorRef = useRef<EditorHandle>(null); // Ref for RichTextEditor 
  const [docTitle, setDocTitle] = useState<string>("Untitled Doc");
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [docSave, setDocSave] = useState<boolean>(false);
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [collaborators, setCollaborators] = useState<number[]>([]);

  const searchParams = useSearchParams();
  const docId = searchParams.get("id");

  const selectedCollaborators = users.filter(user =>
    collaborators.includes(user.id)
  );

  const userToken = useAuthStore((state) => state.accessToken);
  const authLoading = useAuthStore((state) => state.isLoading);

  const fetchDocContent = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/fetch-doc-content/${docId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`API Error!`);
      }

      const data = await response.json();

      setDocTitle(data.document.name);
      editorRef.current?.setContents(
        data.document.content
      );
      setCollaborators(data.document.collaborators);
    } catch (err) {
      console.log(err);
    }
  };

  const saveDocument = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/save-doc`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          // id: documentId,
          name: docTitle,
          content: editorRef.current ? editorRef.current?.getContents() : []
        })
      });

      if (!response.ok) {
        throw new Error(`API Error!`);
      }

      const data = await response.json();

      if (data.document.id) {
        setDocumentId(data.document.id);
        setDocSave(true);
      }
    } catch (err) {
      console.log(err);
    }
  };

  const updateDocument = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/update-doc`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          id: documentId,
          name: docTitle,
          content: editorRef.current ? editorRef.current?.getContents() : []
        })
      });

      if (!response.ok) {
        throw new Error(`API Error!`);
      }

      const data = await response.json();

      if (data.docId) {
        console.log("Doc updated!");
        setDocSave(true);
      }
    } catch (err) {
      console.log(err);
    }
  };

  const exportDocument = async () => {
    const docContent = editorRef.current?.getContents()
    const pdfAsBlob = await pdfExporter.generatePdf(docContent);
    saveAs(pdfAsBlob, `${docTitle}.pdf`);
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/fetch-users`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`API Error!`);
      }

      const data = await response.json();

      setUsers(data.users);
    } catch (err) {
      console.log(err);
    }
  };

  const shareDocument = async () => {
    try {
      if (!documentId) {
        alert("Please save the document before sharing.");
        return;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/share-doc`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          id: documentId,
          collaborators: collaborators
        })
      });

      if (!response.ok) {
        throw new Error(`API Error!`);
      }

      const data = await response.json();

      if (data.docId) {
        console.log("Document shared!");
        setOpen(false);
      }

    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    setDocumentId(docId); // set id of document that was clicked on

    if (authLoading || !userToken) return;

    if (docId) {
      fetchDocContent(); // fetch document content if existing document opened
    }

    fetchUsers(); // fetch users for collaboration

    return () => {
      setDocTitle("Untitled Doc");
      setDocumentId(null);
      setUsers([]);
      setCollaborators([]);
      selectedCollaborators.length = 0;
    }
  }, [docId, userToken, authLoading]);

  useEffect(() => {
    if (!docSave) {
      return;
    }

    const timer = setTimeout(() => {
      setDocSave(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, [docSave]);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">

        <div className="relative mx-auto max-w-5xl">
          <Button variant="outlined" startIcon={<GroupsIcon />} onClick={() => setOpen(true)}>
            Share
          </Button>
          <Modal
            open={open}
            onClose={() => setOpen(false)}
            aria-labelledby="modal-modal-title"
            aria-describedby="modal-modal-description"
          >
            <Box sx={style}>
              <Autocomplete
                multiple
                id="collaborators"
                options={users}
                getOptionLabel={(user) => user.email}
                value={selectedCollaborators}
                onChange={(event, newCollaborators) => {
                  setCollaborators(newCollaborators.map((user) => user.id));
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    variant="standard"
                    label="Collaborators"
                    placeholder="Add people"
                    slotProps={{
                      ...params.slotProps,
                      htmlInput: {
                        ...params.slotProps.htmlInput
                      },
                    }}
                  />
                )}
              />

              <button
                onClick={shareDocument}
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Share Document
              </button>
            </Box>
          </Modal>

          {docSave && (
            <div className="absolute top-0 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2">
              <Alert
                icon={<CheckIcon fontSize="inherit" />}
                severity="success"
                elevation={6}
              >
                Your document was saved successfully!
              </Alert>
            </div>
          )}

          {/* Page heading */}
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-900">
              Document Editor
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Create, edit, and save your documents.
            </p>
          </div>

          {/* Editor container */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">

            {/* Document title */}
            <div className="mb-6">
              <TextField
                id="document-title"
                label="Document Title"
                variant="outlined"
                fullWidth
                value={docTitle}
                onChange={(event) => setDocTitle(event.target.value)}
                placeholder="Enter a document title..."
              />
            </div>

            {/* Text editor */}
            <div className="overflow-hidden rounded-lg border border-gray-200">
              <Editor ref={editorRef} />
            </div>

            {/* Buttons */}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
              <button
                onClick={documentId ? updateDocument : saveDocument}
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                {documentId ? "Save Changes" : "Create Document"}
              </button>
              <button
                onClick={exportDocument}
                className="inline-flex items-center justify-center rounded-lg bg-green-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Export to PDF
              </button>
            </div>

          </div>
        </div>
      </main>
    </>
  );
};