import React, { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import CodeMirror from '@uiw/react-codemirror';
import { githubLight } from '@uiw/codemirror-theme-github';
import { dracula } from '@uiw/codemirror-theme-dracula';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { markdown as markdownLanguage } from '@codemirror/lang-markdown';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import PageHero from '../components/PageHero';
import ImageUploader from '../components/common/ImageUploader';
import './CreatePostPage.css'; 
import {
  FiEdit2,
  FiTag,
  FiType,
  FiFileText,
  FiBookOpen, 
} from 'react-icons/fi';
import { saveArticle, saveQuestion } from '../services/postService';
import { useAuth } from '../contexts/AuthContext';

const initialState = {
  postType: 'question',
  title: '',
  content: '',
  abstract: '',
  tags: '',
  articleImage: null,
  articleImageData: '',
  isUploadingImage: false,
  uploadError: '',
  isSubmitting: false,
};

const CreatePostPage = () => {
  const [state, setState] = useState(initialState);
  const { isPremium } = useAuth();
  const [editorLanguage, setEditorLanguage] = useState('javascript');
  const {
    postType,
    title,
    content,
    abstract,
    tags,
    articleImage,
    articleImageData,
    isUploadingImage,
    uploadError,
    isSubmitting,
  } = state;

  const editorPresets = useMemo(
    () => ({
      javascript: {
        label: 'JavaScript',
        theme: vscodeDark,
        extensions: [javascript({ jsx: true, typescript: true })],
        fontFamily: '"Fira Code", "Source Code Pro", monospace',
        description: 'VS Code inspired dark theme tailored for JavaScript.',
      },
      python: {
        label: 'Python',
        theme: dracula,
        extensions: [python()],
        fontFamily: '"JetBrains Mono", "Cascadia Code", monospace',
        description: 'High-contrast Dracula theme perfect for Python.',
      },
    }),
    []
  );

  const basicEditorExtensions = useMemo(() => [markdownLanguage()], []);

  const activeEditorPreset = editorPresets[editorLanguage] || editorPresets.javascript;

  function handleImageSelected(base64Image) {
    setState((prev) => ({
      ...prev,
      articleImage: base64Image,
      articleImageData: base64Image,
      uploadError: '',
    }));
  }

  const config = useMemo(
    () => ({
      question: {
        headingIcon: <FiEdit2 />,
        headingTitle: 'What do you want to ask?',
        headingSubtitle: 'Fill out the form below to create your question.',
        submitText: 'Publish Question',
        inputs: [
          {
            key: 'title',
            label: 'Title',
            placeholder: 'Start your question with how, what, why, etc.',
            helper: 'Write a clear question title so people can quickly understand your request.',
            icon: <FiType />,
            value: title,
            onChange: (value) => setState((prev) => ({ ...prev, title: value })),
            type: 'input',
          },
          {
            key: 'content',
            label: 'Describe your problem',
            placeholder:
              "Provide as much detail as possible about your problem, what you've tried, and what you expect to happen...",
            icon: <FiFileText />,
            value: content,
            onChange: (value) => setState((prev) => ({ ...prev, content: value })),
            type: 'textarea',
            useEditor: true,
          },
        ],
      },
      article: {
        headingIcon: <FiBookOpen />,
        headingTitle: 'What do you want to share?',
        headingSubtitle: 'Fill out the form below to create your article.',
        submitText: 'Publish Article',
        inputs: [
          {
            key: 'title',
            label: 'Title',
            placeholder: 'Enter a descriptive title',
            helper: '',
            icon: <FiType />,
            value: title,
            onChange: (value) => setState((prev) => ({ ...prev, title: value })),
            type: 'input',
          },
          {
            key: 'articleImage',
            label: 'Add an image',
            helper: 'Upload an illustrative image for your article. Supported formats: JPG, PNG, GIF.',
            customComponent: (
              <ImageUploader
                onImageSelected={handleImageSelected}
                initialImage={articleImageData}
                label="Article Image"
              />
            ),
          },
          {
            key: 'abstract',
            label: 'Abstract',
            placeholder: 'Write a compelling abstract that summarizes your article in one paragraph...',
            icon: <FiFileText />,
            value: abstract,
            onChange: (value) => setState((prev) => ({ ...prev, abstract: value })),
            type: 'textarea',
            rows: 4,
          },
          {
            key: 'articleText',
            label: 'Article Text',
            placeholder:
              'Write your full article here. Share your insights, experiences, and knowledge with the community...',
            icon: <FiFileText />,
            value: content,
            onChange: (value) => setState((prev) => ({ ...prev, content: value })),
            type: 'textarea',
            rows: 10,
          },
        ],
      },
    }),
    [title, content, abstract]
  );

  const current = config[postType];

  const handlePostTypeChange = (type) => {
    setState((prev) => ({ ...prev, postType: type }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setState((prev) => ({ ...prev, isSubmitting: true }));

      const postData = {
        title,
        content: postType === 'article' ? content : '',
        body: postType === 'question' ? content : '',
        abstract: postType === 'article' ? abstract : '',
        tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
        type: postType,
        image: articleImageData, // This is the base64 string
      };

      if (postType === 'article') {
        await saveArticle(postData);
      } else {
        await saveQuestion({
          ...postData,
          imageData: articleImageData,
        });
      }

      setState(initialState);
      alert(`Your ${postType} has been published successfully!`);
    } catch (err) {
      console.error(err);
      alert(err.message || 'Something went wrong while publishing. Please try again.');
    } finally {
      setState((prev) => ({ ...prev, isSubmitting: false }));
    }
  };

  const headerProps =
    postType === 'article'
      ? {
          title: 'Create New Article',
          subtitle: 'Share your knowledge and insights with the community',
          icon: <FiBookOpen />,
          accent: 'emerald',
        }
      : {
          title: 'Create New Question',
          subtitle: 'Ask the community for help and gain fresh perspectives',
          icon: <FiEdit2 />,
          accent: 'primary',
        };

  return (
    <div className="create-page">
      <div style={{ width: 'min(960px, 92vw)', margin: '0 auto', padding: '20px 16px' }}>
        <PageHero {...headerProps} />
      </div>

      <main className="create-page__body">
        <section className="card selection-card">
          <div className="card-heading">
            <div className="card-heading__icon card-heading__icon--magenta">
              <FiFileText />
            </div>
            <div>
              <h2 className="card-heading__title">Choose Your Post Type</h2>
              <p className="card-heading__subtitle">
                Pick the format that best suits what you want to share with the community.
              </p>
            </div>
          </div>

          <div className="post-type-options">
            <button
              type="button"
              className={`post-type-option ${postType === 'question' ? 'is-active' : 'post-type-option--muted'}`}
              aria-pressed={postType === 'question'}
              onClick={() => handlePostTypeChange('question')}
            >
              <span className="post-type-option__icon post-type-option__icon--question">
                <FiEdit2 />
              </span>
              <span className="post-type-option__content">
                <span className="post-type-option__title">Question</span>
                <span className="post-type-option__subtitle">Ask the community for help</span>
              </span>
              <span className="post-type-option__badge">{postType === 'question' ? 'Selected' : 'Select'}</span>
            </button>

            <button
              type="button"
              className={`post-type-option ${
                postType === 'article' ? 'is-active is-article' : 'post-type-option--muted'
              }`}
              aria-pressed={postType === 'article'}
              onClick={() => handlePostTypeChange('article')}
            >
              <span className="post-type-option__icon post-type-option__icon--article">
                <FiBookOpen />
              </span>
              <span className="post-type-option__content">
                <span className="post-type-option__title">Article</span>
                <span className="post-type-option__subtitle">Share your knowledge and insights</span>
              </span>
              <span className="post-type-option__badge">{postType === 'article' ? 'Selected' : 'Select'}</span>
            </button>
          </div>
        </section>

        <section className="card form-card">
          <div className="card-heading">
            <div className={`card-heading__icon ${postType === 'article' ? 'card-heading__icon--emerald' : 'card-heading__icon--blue'}`}>
              {current.headingIcon}
            </div>
            <div>
              <h2 className="card-heading__title">{current.headingTitle}</h2>
              <p className="card-heading__subtitle">{current.headingSubtitle}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="question-form">
            {current.inputs.map((field) => {
              if (field.customComponent) {
                return (
                  <div key={field.key} className="form-field">
                    {field.label && <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>}
                    {field.customComponent}
                    {field.helper && <p className="helper-text">{field.helper}</p>}
                  </div>
                );
              }

              const isTextarea = field.type === 'textarea';
              const shouldUseEditor = Boolean(field.useEditor);
              const isPremiumEditor = shouldUseEditor && isPremium;

              return (
                <div key={field.key} className="form-field">
                  <label htmlFor={field.key}>{field.label}</label>
                  {shouldUseEditor ? (
                    isPremiumEditor ? (
                      <div className="premium-editor">
                        <div className="editor-toolbar">
                          <div className="editor-toolbar__label">Editor mode</div>
                          <select
                            id={`${field.key}-language`}
                            className="editor-toolbar__select"
                            value={editorLanguage}
                            onChange={(event) => setEditorLanguage(event.target.value)}
                          >
                            {Object.entries(editorPresets).map(([key, preset]) => (
                              <option key={key} value={key}>
                                {preset.label}
                              </option>
                            ))}
                          </select>
                          <span className="editor-toolbar__hint">{activeEditorPreset.description}</span>
                        </div>
                        <div
                          className="code-editor-container"
                          style={{ '--editor-font-family': activeEditorPreset.fontFamily }}
                        >
                          <CodeMirror
                            value={field.value}
                            height="320px"
                            theme={activeEditorPreset.theme}
                            extensions={activeEditorPreset.extensions}
                            basicSetup={{
                              lineNumbers: true,
                              highlightActiveLine: true,
                              foldGutter: true,
                            }}
                            onChange={(value) => field.onChange(value)}
                          />
                        </div>
                        <div className="markdown-preview">
                          <div className="markdown-preview__header">Live preview</div>
                          <div className="markdown-preview__body">
                            <ReactMarkdown>
                              {field.value || '*Start typing to see the preview...*'}
                            </ReactMarkdown>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="basic-editor">
                        <CodeMirror
                          value={field.value}
                          height="320px"
                          theme={githubLight}
                          extensions={basicEditorExtensions}
                          basicSetup={{
                            lineNumbers: true,
                            highlightActiveLine: false,
                            foldGutter: false,
                          }}
                          onChange={(value) => field.onChange(value)}
                        />
                        <p className="helper-text is-upgrade">
                          Premium members unlock JS/Python modes, themes, and live preview.
                        </p>
                      </div>
                    )
                  ) : (
                    <div className={isTextarea ? 'textarea-wrapper' : 'input-wrapper'}>
                      {field.icon}
                      {isTextarea ? (
                        <textarea
                          id={field.key}
                          rows={field.rows ?? 8}
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.value)}
                          placeholder={field.placeholder}
                        />
                      ) : (
                        <input
                          id={field.key}
                          type="text"
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.value)}
                          placeholder={field.placeholder}
                        />
                      )}
                    </div>
                  )}
                  {field.helper && <p className="helper-text">{field.helper}</p>}
                </div>
              );
            })}

            <div className="form-field">
              <label htmlFor="tags">Tags</label>
              <div className="input-wrapper">
                <FiTag />
                <input
                  id="tags"
                  type="text"
                  value={tags}
                  onChange={(e) => setState((prev) => ({ ...prev, tags: e.target.value }))}
                  placeholder={`Add up to 3 relevant tags (e.g., ${postType === 'article' ? 'Design, UX, API' : 'JavaScript, React, API'})`}
                />
              </div>
              <p className="helper-text">Separate tags with commas to help others find your {postType}.</p>
            </div>

            <div className="form-actions">
              <button type="submit" className="submit-button" disabled={isSubmitting}>
                <FiEdit2 />
                {isSubmitting ? 'Publishing...' : current.submitText}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
};

export default CreatePostPage;
