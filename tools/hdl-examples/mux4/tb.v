// Self-checking testbench for the 4-to-1 multiplexer
`timescale 1ns/1ps
module mux4_tb;
  reg  [3:0] d;
  reg  [1:0] sel;
  wire       y;
  integer    pass, s;
  integer    errors = 0;

  mux4 dut (.d(d), .sel(sel), .y(y));

  initial begin
    for (pass = 0; pass < 2; pass = pass + 1) begin
      d = (pass == 0) ? 4'b1010 : 4'b0110;
      for (s = 0; s < 4; s = s + 1) begin
        sel = s;
        #10;
        // the output must equal the selected data bit
        if (y !== d[s]) begin
          $display("FAIL: wrong output for sel = %0d", s);
          errors = errors + 1;
        end
      end
    end
    $display("Mux test done: %0d errors", errors);
    $finish;
  end
endmodule
