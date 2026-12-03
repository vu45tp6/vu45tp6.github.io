fixture_dir = fileparts(mfilename('fullpath'));
cases = jsondecode(fileread(fullfile(fixture_dir, 'complex-reference-input.json')));
result = cell(numel(cases),1);
for k = 1:numel(cases)
    A = complex(cases(k).re,cases(k).im);
    s = svd(A);
    r = struct('rank',rank(A),'singularValues',s);
    if size(A,1)==size(A,2)
        lambda=eig(A);
        r.eigenReal=real(lambda);r.eigenImag=imag(lambda);
        r.detReal=real(det(A));r.detImag=imag(det(A));
        r.traceReal=real(trace(A));r.traceImag=imag(trace(A));
    end
    result{k}=r;
end
fid=fopen(fullfile(fixture_dir, 'complex-reference-matlab.json'),'w');
fprintf(fid,'%s',jsonencode(result));fclose(fid);
fprintf('MATLAB reference: %d real/complex matrix cases.\n',numel(cases));
