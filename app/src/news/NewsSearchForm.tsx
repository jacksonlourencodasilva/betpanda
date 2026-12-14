import { useForm } from "react-hook-form";
import { t } from "../i18n";

export interface NewsSearchFormProps {
  initialTerm: string;
  onSearch: (searchTerm: string) => void;
}

interface NewsSearchFormValues {
  term: string;
}

/**
 * A title search that only reports on submit, so each search costs one request rather than one per
 * keystroke. Remount it with a new key to reset the input when the URL's term changes.
 */
export function NewsSearchForm({ initialTerm, onSearch }: NewsSearchFormProps): JSX.Element {
  const { register, handleSubmit } = useForm<NewsSearchFormValues>({ defaultValues: { term: initialTerm } });

  const submitSearch = ({ term }: NewsSearchFormValues): void => {
    onSearch(term.trim());
  };

  return (
    <form
      role="search"
      className="news-search"
      data-testid="news-search"
      onSubmit={handleSubmit(submitSearch)}
    >
      <input
        type="search"
        className="news-search-input"
        data-testid="news-search-input"
        {...register("term")}
        placeholder={t("meta.news.search.placeholder", undefined, "Search news")}
        aria-label={t("meta.news.search.label", undefined, "Search news by title")}
      />
      <button
        type="submit"
        className="btn btn-primary news-search-submit"
        data-testid="news-search-submit"
      >
        {t("meta.news.search.submit", undefined, "Search")}
      </button>
    </form>
  );
}

export default NewsSearchForm;
