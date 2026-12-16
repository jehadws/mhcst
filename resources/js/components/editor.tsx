import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useSite } from '@/context/site-context';
import { cn } from '@/lib/utils';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, ChevronDown, Image as ImageIcon, Italic, Link as LinkIcon, List, ListOrdered, Quote, Redo, Undo } from 'lucide-react';
import { useState } from 'react';

interface EditorProps {
  content: string;
  onChange: (content: string) => void;
  editable?: boolean;
}

const headingOptions = [
  { label: 'فقرة', value: 0 },
  { label: 'عنوان 1', value: 1 },
  { label: 'عنوان 2', value: 2 },
  { label: 'عنوان 3', value: 3 },
  { label: 'عنوان 4', value: 4 },
  { label: 'عنوان 5', value: 5 },
  { label: 'عنوان 6', value: 6 },
];

export default function Editor({ content, onChange, editable = true }: EditorProps) {
  const { dir } = useSite();
  const [linkUrl, setLinkUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [linkOpen, setLinkOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-primary underline underline-offset-4',
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'rounded-lg border border-border',
        },
      }),
    ],
    content: content,
    editable: editable,
    onUpdate: ({ editor }) => {
      if (!editable) return;
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none prose-stone dark:prose-invert prose-headings:font-bold prose-p:leading-relaxed focus:outline-none',
        'data-placeholder': 'Write your content here...',
      },
    },
  });

  if (!editor) {
    return null;
  }

  const addLink = () => {
    if (linkUrl) {
      editor.chain().focus().setLink({ href: linkUrl }).run();
      setLinkUrl('');
      setLinkOpen(false);
    }
  };

  const addImage = () => {
    if (imageUrl) {
      editor.chain().focus().setImage({ src: imageUrl }).run();
      setImageUrl('');
      setImageOpen(false);
    }
  };

  const getCurrentHeading = () => {
    if (editor.isActive('paragraph')) return 'فقرة';
    for (let i = 1; i <= 6; i++) {
      if (editor.isActive('heading', { level: i })) {
        return `عنوان ${i}`;
      }
    }
    return 'فقرة';
  };

  return (
    <div className="">
      {editable && (
        <div className="flex flex-wrap gap-2 border-b p-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-2">
                {getCurrentHeading()}
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {headingOptions.map((option) => (
                <DropdownMenuItem
                  key={option.value}
                  className={cn(
                    'flex items-center gap-2',
                    (option.value === 0 && editor.isActive('paragraph')) || (option.value > 0 && editor.isActive('heading', { level: option.value }))
                      ? 'bg-accent'
                      : '',
                  )}
                  onClick={() => {
                    if (option.value === 0) {
                      editor.chain().focus().setParagraph().run();
                    } else {
                      editor
                        .chain()
                        .focus()
                        .toggleHeading({ level: option.value as 1 | 2 | 3 | 4 | 5 | 6 })
                        .run();
                    }
                  }}
                >
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="bg-border mx-2 h-4 w-px self-center" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={cn(editor.isActive('bold') && 'bg-accent')}
          >
            <Bold className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={cn(editor.isActive('italic') && 'bg-accent')}
          >
            <Italic className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={cn(editor.isActive('bulletList') && 'bg-accent')}
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={cn(editor.isActive('orderedList') && 'bg-accent')}
          >
            <ListOrdered className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={cn(editor.isActive('blockquote') && 'bg-accent')}
          >
            <Quote className="h-4 w-4" />
          </Button>
          <Popover open={linkOpen} onOpenChange={setLinkOpen}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className={cn(editor.isActive('link') && 'bg-accent')}>
                <LinkIcon className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter URL"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addLink()}
                />
                <Button onClick={addLink}>Add</Button>
              </div>
            </PopoverContent>
          </Popover>
          <Popover open={imageOpen} onOpenChange={setImageOpen}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm">
                <ImageIcon className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter image URL"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addImage()}
                />
                <Button onClick={addImage}>Add</Button>
              </div>
            </PopoverContent>
          </Popover>
          <div className="ms-auto flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().undo().run()}>
              <Undo className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().redo().run()}>
              <Redo className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
      <EditorContent editor={editor} dir={dir} className="tiptap-content min-h-[200px] max-w-none p-4" disabled={!editable} />
    </div>
  );
}
